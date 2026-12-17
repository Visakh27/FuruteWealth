package com.futurewealth

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.UriMatcher
import android.database.Cursor
import android.database.MatrixCursor
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import java.io.File

/**
 * Read-only ContentProvider exposing FutureWealth's local op-sqlite database
 * (`future_wealth.db`) to the Personal Assistant app on the same device.
 */
class WealthContentProvider : ContentProvider() {

    companion object {
        const val AUTHORITY = "com.futurewealth.provider"
        private const val DB_NAME = "future_wealth.db"

        private const val CODE_HOLDINGS = 1
        private const val CODE_GOALS = 2
        private const val CODE_DEBTS = 3
        private const val CODE_SIPS = 4
        private const val CODE_SUMMARY = 5

        private val uriMatcher = UriMatcher(UriMatcher.NO_MATCH).apply {
            addURI(AUTHORITY, "holdings", CODE_HOLDINGS)
            addURI(AUTHORITY, "goals", CODE_GOALS)
            addURI(AUTHORITY, "debts", CODE_DEBTS)
            addURI(AUTHORITY, "sips", CODE_SIPS)
            addURI(AUTHORITY, "summary", CODE_SUMMARY)
        }
    }

    override fun onCreate(): Boolean = true

    private fun openReadOnlyDb(ctx: Context): SQLiteDatabase? {
        val candidates = listOfNotNull(
            ctx.getDatabasePath(DB_NAME),
            File(ctx.filesDir, DB_NAME),
            File(ctx.filesDir, "databases/$DB_NAME")
        )
        val dbFile = candidates.firstOrNull { it.exists() && it.length() > 0 } ?: return null
        return try {
            SQLiteDatabase.openDatabase(
                dbFile.absolutePath,
                null,
                SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS
            )
        } catch (_: Exception) {
            null
        }
    }

    override fun query(
        uri: Uri,
        projection: Array<out String>?,
        selection: String?,
        selectionArgs: Array<out String>?,
        sortOrder: String?
    ): Cursor? {
        val ctx = context ?: return null
        val match = uriMatcher.match(uri)
        if (match == UriMatcher.NO_MATCH) return null

        val db = openReadOnlyDb(ctx.applicationContext)
        return try {
            when (match) {
                CODE_HOLDINGS -> queryHoldings(db)
                CODE_GOALS -> queryGoals(db)
                CODE_DEBTS -> queryDebts(db)
                CODE_SIPS -> querySips(db)
                CODE_SUMMARY -> querySummary(db)
                else -> null
            }
        } finally {
            db?.close()
        }
    }

    private fun queryHoldings(db: SQLiteDatabase?): Cursor {
        val cursor = MatrixCursor(
            arrayOf("id", "name", "category", "role", "status", "current_value", "invested_value", "platform")
        )
        if (db == null) return cursor
        runCatching {
            db.rawQuery(
                "SELECT id, name, category, role, status, current_value, invested_value, platform FROM investments",
                null
            ).use { c ->
                while (c.moveToNext()) {
                    cursor.addRow(
                        arrayOf<Any?>(
                            c.getString(0),
                            c.getString(1),
                            c.getString(2),
                            c.getString(3),
                            c.getString(4),
                            c.getDouble(5),
                            c.getDouble(6),
                            c.getString(7)
                        )
                    )
                }
            }
        }
        return cursor
    }

    private fun queryGoals(db: SQLiteDatabase?): Cursor {
        val cursor = MatrixCursor(
            arrayOf("id", "target_date", "category", "title", "target_metric", "status")
        )
        if (db == null) return cursor
        runCatching {
            db.rawQuery(
                "SELECT id, target_date, category, title, target_metric, status FROM action_items",
                null
            ).use { c ->
                while (c.moveToNext()) {
                    cursor.addRow(
                        arrayOf<Any?>(
                            c.getString(0),
                            c.getString(1),
                            c.getString(2),
                            c.getString(3),
                            c.getString(4),
                            c.getString(5)
                        )
                    )
                }
            }
        }
        return cursor
    }

    private fun queryDebts(db: SQLiteDatabase?): Cursor {
        val cursor = MatrixCursor(
            arrayOf("id", "name", "type", "monthly_emi", "interest_rate", "principal_balance", "status")
        )
        if (db == null) return cursor
        runCatching {
            db.rawQuery(
                "SELECT id, name, type, monthly_emi, interest_rate, principal_balance, status FROM debts",
                null
            ).use { c ->
                while (c.moveToNext()) {
                    cursor.addRow(
                        arrayOf<Any?>(
                            c.getString(0),
                            c.getString(1),
                            c.getString(2),
                            c.getDouble(3),
                            if (c.isNull(4)) 0.0 else c.getDouble(4),
                            if (c.isNull(5)) 0.0 else c.getDouble(5),
                            c.getString(6)
                        )
                    )
                }
            }
        }
        return cursor
    }

    private fun querySips(db: SQLiteDatabase?): Cursor {
        val cursor = MatrixCursor(
            arrayOf("id", "name", "goal_bucket", "monthly_amount", "is_active")
        )
        if (db == null) return cursor
        runCatching {
            db.rawQuery(
                "SELECT id, name, goal_bucket, monthly_amount, is_active FROM custom_sips",
                null
            ).use { c ->
                while (c.moveToNext()) {
                    cursor.addRow(
                        arrayOf<Any?>(
                            c.getString(0),
                            c.getString(1),
                            c.getString(2),
                            c.getDouble(3),
                            c.getInt(4)
                        )
                    )
                }
            }
        }
        return cursor
    }

    private fun querySummary(db: SQLiteDatabase?): Cursor {
        val cursor = MatrixCursor(
            arrayOf("total_current_value", "total_invested_value", "total_debt_principal", "total_monthly_emi", "total_active_sip")
        )
        var currentVal = 0.0
        var investedVal = 0.0
        var debtPrincipal = 0.0
        var monthlyEmi = 0.0
        var activeSip = 0.0

        if (db != null) {
            runCatching {
                db.rawQuery(
                    "SELECT COALESCE(SUM(current_value), 0), COALESCE(SUM(invested_value), 0) FROM investments",
                    null
                ).use { c ->
                    if (c.moveToFirst()) {
                        currentVal = c.getDouble(0)
                        investedVal = c.getDouble(1)
                    }
                }
            }
            runCatching {
                db.rawQuery(
                    "SELECT COALESCE(SUM(principal_balance), 0), COALESCE(SUM(monthly_emi), 0) FROM debts WHERE status = 'Active'",
                    null
                ).use { c ->
                    if (c.moveToFirst()) {
                        debtPrincipal = c.getDouble(0)
                        monthlyEmi = c.getDouble(1)
                    }
                }
            }
            runCatching {
                db.rawQuery(
                    "SELECT COALESCE(SUM(monthly_amount), 0) FROM custom_sips WHERE is_active = 1",
                    null
                ).use { c ->
                    if (c.moveToFirst()) {
                        activeSip = c.getDouble(0)
                    }
                }
            }
        }

        cursor.addRow(arrayOf(currentVal, investedVal, debtPrincipal, monthlyEmi, activeSip))
        return cursor
    }

    override fun getType(uri: Uri): String? = when (uriMatcher.match(uri)) {
        CODE_HOLDINGS -> "vnd.android.cursor.dir/vnd.$AUTHORITY.holdings"
        CODE_GOALS -> "vnd.android.cursor.dir/vnd.$AUTHORITY.goals"
        CODE_DEBTS -> "vnd.android.cursor.dir/vnd.$AUTHORITY.debts"
        CODE_SIPS -> "vnd.android.cursor.dir/vnd.$AUTHORITY.sips"
        CODE_SUMMARY -> "vnd.android.cursor.item/vnd.$AUTHORITY.summary"
        else -> null
    }

    override fun insert(uri: Uri, values: ContentValues?): Uri? = null

    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0

    override fun update(
        uri: Uri,
        values: ContentValues?,
        selection: String?,
        selectionArgs: Array<out String>?
    ): Int = 0
}

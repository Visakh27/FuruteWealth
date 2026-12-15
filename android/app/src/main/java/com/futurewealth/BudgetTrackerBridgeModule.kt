package com.futurewealth

import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReactContext
import com.facebook.react.ReactPackage
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.bridge.NativeModule

class BudgetTrackerBridgeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BudgetTrackerBridge"

    @ReactMethod
    fun getMonthlyExpense(year: Int, month: Int, promise: Promise) {
        try {
            val uri = Uri.parse(
                "content://com.example.budgettracker.provider/monthly_expenses?year=$year&month=$month"
            )
            val cursor = reactApplicationContext.contentResolver.query(
                uri,
                null,
                null,
                null,
                null
            )
            if (cursor == null) {
                promise.reject(
                    "PROVIDER_UNAVAILABLE",
                    "Budget Tracker provider not found. Install/update Budget Tracker from D:\\My-Application."
                )
                return
            }
            cursor.use {
                if (it.moveToFirst()) {
                    val totalIdx = it.getColumnIndex("totalExpense")
                    val countIdx = it.getColumnIndex("expenseCount")
                    val totalExpense = if (totalIdx >= 0) it.getDouble(totalIdx) else 0.0
                    val expenseCount = if (countIdx >= 0) it.getInt(countIdx) else 0

                    val result = Arguments.createMap().apply {
                        putInt("year", year)
                        putInt("month", month)
                        putDouble("totalExpense", totalExpense)
                        putInt("expenseCount", expenseCount)
                    }
                    promise.resolve(result)
                } else {
                    val result = Arguments.createMap().apply {
                        putInt("year", year)
                        putInt("month", month)
                        putDouble("totalExpense", 0.0)
                        putInt("expenseCount", 0)
                    }
                    promise.resolve(result)
                }
            }
        } catch (e: Exception) {
            promise.reject("QUERY_ERROR", e.message ?: "Failed to query Budget Tracker", e)
        }
    }
}

class BudgetTrackerBridgePackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
        listOf(BudgetTrackerBridgeModule(reactContext))

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}

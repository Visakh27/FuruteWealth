import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import type { MonthlyTrackerRow } from '../engine/types';

export async function shareJsonBackup(jsonPayload: string): Promise<void> {
  const stamp = new Date().toISOString().slice(0, 10);
  const path = `${RNFS.DocumentDirectoryPath}/FutureWealth_Backup_${stamp}.json`;
  await RNFS.writeFile(path, jsonPayload, 'utf8');
  await Share.open({
    url: `file://${path}`,
    type: 'application/json',
    title: 'Save FutureWealth Backup',
  });
}

export async function shareMonthlyTrackerCsv(rows: MonthlyTrackerRow[]): Promise<void> {
  const headers = [
    'Month',
    'Phase',
    'Net Salary',
    'Household+Chitty',
    'EMIs',
    'Insurance Fund',
    'Emergency TopUp',
    'Liquid Withdrawal',
    'Est Liquid Bal',
    'Car SIP',
    'Car Fund Bal',
    'House Hybrid SIP',
    'STP',
    'Cons Hybrid Bal',
    'House Liquid TopUp',
    'House Liquid Bal',
    'Nifty SIP',
    'SmallCap SIP',
    'Gold SIP',
    'Ret MF Bal',
    'Status',
  ];
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.label,
        r.phase,
        r.netSalary,
        r.householdPlusChitty,
        r.loanCcCarEmis,
        r.insuranceFund,
        r.emergencyLiquidTopUp,
        r.liquidFundWithdrawal,
        r.estLiquidBalance,
        r.carSip,
        r.carFundBalance,
        r.houseHybridSip,
        r.stpHybridToHouseLiquid,
        r.consHybridBalance,
        r.houseLiquidTopUp,
        r.houseLiquidBalance,
        r.nifty50Sip,
        r.smallCapSip,
        r.goldFofSip,
        r.retirementMfBalance,
        r.status,
      ].join(','),
    ),
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  const path = `${RNFS.DocumentDirectoryPath}/FutureWealth_Tracker_${stamp}.csv`;
  await RNFS.writeFile(path, lines.join('\n'), 'utf8');
  await Share.open({
    url: `file://${path}`,
    type: 'text/csv',
    title: 'Export Monthly Tracker CSV',
  });
}

export async function pickAndReadBackupJson(): Promise<string | null> {
  try {
    const res = await DocumentPicker.pickSingle({
      type: [DocumentPicker.types.allFiles],
      copyTo: 'cachesDirectory',
    });
    const uri = res.fileCopyUri ?? res.uri;
    return await RNFS.readFile(uri, 'utf8');
  } catch (err) {
    if (DocumentPicker.isCancel(err)) return null;
    throw err;
  }
}

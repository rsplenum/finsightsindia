/** What a household owns less what it owes, and how much of it could be turned into cash soon. The home loan is set against the home, so the
 * liquid figure leaves both out, along with retirement accounts that are locked; other loans and card dues are due whatever is locked. Pure, no screen code. */
export interface Holdings { cash: number; equity: number; retirement: number; gold: number; property: number; homeLoan: number; otherDebt: number }
export interface NetWorth { assets: number; debts: number; net: number; liquidAssets: number; liquid: number; /** Percent of assets; none with no assets. */ debtPct?: number; liquidPct?: number }
export function netWorth(x: Holdings): NetWorth {
  const liquidAssets = x.cash + x.equity + x.gold, assets = liquidAssets + x.retirement + x.property, debts = x.homeLoan + x.otherDebt;
  return { assets, debts, net: assets - debts, liquidAssets, liquid: liquidAssets - x.otherDebt, ...(assets > 0 ? { debtPct: (debts / assets) * 100, liquidPct: (liquidAssets / assets) * 100 } : {}) };
}

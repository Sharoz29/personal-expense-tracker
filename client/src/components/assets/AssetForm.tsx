import { useState } from "react";
import type { Asset, AssetType, Account } from "../../types";

interface AssetFormProps {
  assetTypes: AssetType[];
  accounts: Account[];
  asset?: Asset | null;
  onSubmit: (data: {
    name: string;
    asset_type_id: number;
    current_value: number;
    weight_tolas?: number | null;
    account_id?: number;
  }) => Promise<void>;
  onCancel: () => void;
}

// Convert total tolas to tola, masha, ratti components
function tolasToComponents(totalTolas: number): { tola: number; masha: number; ratti: number } {
  const tola = Math.floor(totalTolas);
  const remainingTolas = totalTolas - tola;
  const totalMasha = remainingTolas * 12;
  const masha = Math.floor(totalMasha);
  const remainingMasha = totalMasha - masha;
  const ratti = Math.round(remainingMasha * 8);
  return { tola, masha, ratti };
}

// Convert tola, masha, ratti to total tolas
function componentsToTolas(tola: number, masha: number, ratti: number): number {
  return tola + (masha / 12) + (ratti / (12 * 8));
}

export default function AssetForm({ assetTypes, accounts, asset, onSubmit, onCancel }: AssetFormProps) {
  const [name, setName] = useState(asset?.name ?? "");
  const [assetTypeId, setAssetTypeId] = useState(asset?.asset_type_id ?? (assetTypes[0]?.id ?? 0));
  const [currentValue, setCurrentValue] = useState(asset?.current_value?.toString() ?? "");

  // Split existing weight into components
  const initialComponents = asset?.weight_tolas ? tolasToComponents(asset.weight_tolas) : { tola: 0, masha: 0, ratti: 0 };
  const [weightTola, setWeightTola] = useState(initialComponents.tola.toString());
  const [weightMasha, setWeightMasha] = useState(initialComponents.masha.toString());
  const [weightRatti, setWeightRatti] = useState(initialComponents.ratti.toString());

  // Converter state
  const [grams, setGrams] = useState("");
  const [milligrams, setMilligrams] = useState("");

  const [accountId, setAccountId] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!asset;
  const selectedAssetType = assetTypes.find((t) => t.id === assetTypeId);
  const isGoldJewelry = selectedAssetType?.name?.toLowerCase().includes("gold");

  // Converter: 1 tola = 11.664 grams
  const handleConvertToTola = () => {
    const totalGrams = (Number(grams) || 0) + (Number(milligrams) || 0) / 1000;
    if (totalGrams <= 0) return;

    const totalTolas = totalGrams / 11.664;
    const components = tolasToComponents(totalTolas);
    setWeightTola(components.tola.toString());
    setWeightMasha(components.masha.toString());
    setWeightRatti(components.ratti.toString());

    // Clear converter fields
    setGrams("");
    setMilligrams("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Name is required"); return; }
    if (!currentValue || Number(currentValue) < 0) { setError("Value must be >= 0"); return; }
    setSubmitting(true);
    setError(null);
    try {
      // Calculate total tolas from components if gold
      let totalTolas: number | null = null;
      if (isGoldJewelry) {
        const tola = Number(weightTola) || 0;
        const masha = Number(weightMasha) || 0;
        const ratti = Number(weightRatti) || 0;
        if (tola > 0 || masha > 0 || ratti > 0) {
          totalTolas = componentsToTolas(tola, masha, ratti);
        }
      }

      await onSubmit({
        name: name.trim(),
        asset_type_id: assetTypeId,
        current_value: Number(currentValue),
        weight_tolas: totalTolas,
        ...(accountId && !isEditing ? { account_id: accountId } : {}),
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to save");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="text-red-600 text-sm p-2 bg-red-50 rounded">{error}</div>}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Honda City 2023"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
        <select
          value={assetTypeId}
          onChange={(e) => setAssetTypeId(Number(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {assetTypes.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Current Value</label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={currentValue}
          onChange={(e) => setCurrentValue(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      {isGoldJewelry && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Weight (Optional)</label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Tola</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={weightTola}
                  onChange={(e) => setWeightTola(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Masha</label>
                <input
                  type="number"
                  min="0"
                  max="11"
                  step="1"
                  value={weightMasha}
                  onChange={(e) => setWeightMasha(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Ratti</label>
                <input
                  type="number"
                  min="0"
                  max="7"
                  step="1"
                  value={weightRatti}
                  onChange={(e) => setWeightRatti(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1.5">1 Tola = 12 Masha, 1 Masha = 8 Ratti</p>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Convert from Grams</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Grams</label>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={grams}
                  onChange={(e) => setGrams(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Milligrams</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={milligrams}
                  onChange={(e) => setMilligrams(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleConvertToTola}
              className="mt-3 w-full px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Convert to Tola/Masha/Ratti
            </button>
            <p className="text-xs text-gray-500 mt-2">1 Tola = 11.664 grams</p>
          </div>
        </div>
      )}

      {!isEditing && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Deduct from Account</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={0}>None (don't deduct)</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          {accountId > 0 && (
            <p className="text-xs text-amber-600 mt-1">
              The asset value will be deducted from this account's balance.
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {submitting ? "Saving..." : asset ? "Update" : "Add Asset"}
        </button>
      </div>
    </form>
  );
}

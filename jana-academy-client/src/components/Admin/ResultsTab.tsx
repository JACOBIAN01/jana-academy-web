import React, { useId, useState } from "react";
import { useDialog } from "../UI/useDialog";
import { Crown } from "lucide-react";
import PlaceMedal from "../UI/PlaceMedal";

type YearlyResultItem = {
  _id: string;
  year: number;
  first: string;
  second: string;
  third: string;
};

type JaqplResultItem = {
  _id: string;
  year: number;
  champion: string;
  runner_up: string;
};

type ResultsTabProps = {
  yearlyResults: YearlyResultItem[];
  jaqplResults: JaqplResultItem[];
  onSaveYearlyResult: (form: { year: string; first: string; second: string; third: string }, id?: string) => Promise<void>;
  onDeleteYearlyResult: (id: string) => Promise<void>;
  onSaveJaqplResult: (form: { year: string; champion: string; runner_up: string }, id?: string) => Promise<void>;
  onDeleteJaqplResult: (id: string) => Promise<void>;
};

export default function ResultsTab({
  yearlyResults,
  jaqplResults,
  onSaveYearlyResult,
  onDeleteYearlyResult,
  onSaveJaqplResult,
  onDeleteJaqplResult,
}: ResultsTabProps) {
  const fieldId = useId(); // ties each label to its field
  // --- Local Yearly Modal States ---
  const [isYearlyModalOpen, setIsYearlyModalOpen] = useState(false);
  const [editingYearly, setEditingYearly] = useState<YearlyResultItem | null>(null);
  const [yearlyForm, setYearlyForm] = useState({ year: "", first: "", second: "", third: "" });

  // --- Local JAQPL Modal States ---
  const [isJaqplModalOpen, setIsJaqplModalOpen] = useState(false);
  const [editingJaqpl, setEditingJaqpl] = useState<JaqplResultItem | null>(null);
  const [jaqplForm, setJaqplForm] = useState({ year: "", champion: "", runner_up: "" });

  const { ref: yearlyRef, dialogProps: yearlyProps } = useDialog(isYearlyModalOpen, () => setIsYearlyModalOpen(false));
  const { ref: jaqplRef, dialogProps: jaqplProps } = useDialog(isJaqplModalOpen, () => setIsJaqplModalOpen(false));

  const handleOpenAddYearly = () => {
    setEditingYearly(null);
    setYearlyForm({ year: "", first: "", second: "", third: "" });
    setIsYearlyModalOpen(true);
  };

  const handleOpenEditYearly = (res: YearlyResultItem) => {
    setEditingYearly(res);
    setYearlyForm({
      year: String(res.year),
      first: res.first,
      second: res.second,
      third: res.third,
    });
    setIsYearlyModalOpen(true);
  };

  const handleYearlySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onSaveYearlyResult(yearlyForm, editingYearly?._id);
      setIsYearlyModalOpen(false);
      setEditingYearly(null);
      setYearlyForm({ year: "", first: "", second: "", third: "" });
    } catch (err) {
      // Error is alerted by the parent coordinating handler
      console.error(err);
    }
  };

  const handleOpenAddJaqpl = () => {
    setEditingJaqpl(null);
    setJaqplForm({ year: "", champion: "", runner_up: "" });
    setIsJaqplModalOpen(true);
  };

  const handleOpenEditJaqpl = (res: JaqplResultItem) => {
    setEditingJaqpl(res);
    setJaqplForm({
      year: String(res.year),
      champion: res.champion,
      runner_up: res.runner_up,
    });
    setIsJaqplModalOpen(true);
  };

  const handleJaqplSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onSaveJaqplResult(jaqplForm, editingJaqpl?._id);
      setIsJaqplModalOpen(false);
      setEditingJaqpl(null);
      setJaqplForm({ year: "", champion: "", runner_up: "" });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-left">
      {/* Yearly Results Grid/Management */}
      <div className="bg-white border border-stone-200 rounded-md p-6 md:p-8 space-y-6">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-lg font-bold text-stone-900">
            Yearly Quiz Session Final Results
          </h3>
          <button
            onClick={handleOpenAddYearly}
            className="bg-laal-600 hover:bg-laal-700 text-white font-semibold px-4 py-2 rounded-sm text-xs transition cursor-pointer"
          >
            + Add Yearly Result
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-sm font-semibold text-stone-500 pb-3">
                <th className="pb-3 pr-4">Year</th>
                <th className="pb-3 pr-4"><span className="inline-flex items-center gap-1.5"><PlaceMedal place={1} />1st Place</span></th>
                <th className="pb-3 pr-4"><span className="inline-flex items-center gap-1.5"><PlaceMedal place={2} />2nd Place</span></th>
                <th className="pb-3 pr-4"><span className="inline-flex items-center gap-1.5"><PlaceMedal place={3} />3rd Place</span></th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-sm">
              {yearlyResults.map((res) => (
                <tr key={res._id} className="hover:bg-laal-50/10">
                  <td className="py-3 pr-4 font-bold text-stone-900">{res.year}</td>
                  <td className="py-3 pr-4 text-stone-800">{res.first}</td>
                  <td className="py-3 pr-4 text-stone-800">{res.second}</td>
                  <td className="py-3 pr-4 text-stone-800">{res.third}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditYearly(res)}
                        className="min-h-10 px-3 rounded-sm bg-stone-50 border border-stone-200 text-stone-700 hover:bg-laal-50 hover:text-laal-600 hover:border-laal-200 transition text-xs font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteYearlyResult(res._id)}
                        className="min-h-10 px-3 rounded-sm bg-laal-50 border border-laal-200 text-laal-700 hover:bg-laal-100 transition text-xs font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {yearlyResults.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-500">
                    No yearly results available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* JAQPL Results Grid/Management */}
      <div className="bg-white border border-stone-200 rounded-md p-6 md:p-8 space-y-6">
        <div className="flex justify-between items-center border-b border-stone-200 pb-3">
          <h3 className="text-lg font-bold text-stone-900">
            Jana Academy Quiz Premier League
          </h3>
          <button
            onClick={handleOpenAddJaqpl}
            className="bg-laal-600 hover:bg-laal-700 text-white font-semibold px-4 py-2 rounded-sm text-xs transition cursor-pointer"
          >
            + Add JAQPL Result
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-sm font-semibold text-stone-500 pb-3">
                <th className="pb-3 pr-4">Year</th>
                <th className="pb-3 pr-4"><span className="inline-flex items-center gap-1.5"><Crown aria-hidden="true" className="h-4 w-4 shrink-0 text-zari-500" />Champion</span></th>
                <th className="pb-3 pr-4"><span className="inline-flex items-center gap-1.5"><PlaceMedal place={2} />Runner-up</span></th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-sm">
              {jaqplResults.map((res) => (
                <tr key={res._id} className="hover:bg-laal-50/10">
                  <td className="py-3 pr-4 font-bold text-stone-900">{res.year}</td>
                  <td className="py-3 pr-4 text-stone-800">{res.champion}</td>
                  <td className="py-3 pr-4 text-stone-800">{res.runner_up}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditJaqpl(res)}
                        className="min-h-10 px-3 rounded-sm bg-stone-50 border border-stone-200 text-stone-700 hover:bg-laal-50 hover:text-laal-600 hover:border-laal-200 transition text-xs font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteJaqplResult(res._id)}
                        className="min-h-10 px-3 rounded-sm bg-laal-50 border border-laal-200 text-laal-700 hover:bg-laal-100 transition text-xs font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {jaqplResults.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-stone-500">
                    No JAQPL results available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Yearly Modal */}
      {isYearlyModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div
            ref={yearlyRef}
            {...yearlyProps}
            aria-labelledby={`${fieldId}-yearly-title`}
            className="bg-white rounded-md shadow-xl w-full max-w-md p-6 border border-stone-200 space-y-4 outline-none"
          >
            <h3 id={`${fieldId}-yearly-title`} className="text-lg font-bold text-stone-900">
              {editingYearly ? "Edit Yearly Result" : "Add Yearly Result"}
            </h3>

            <form onSubmit={handleYearlySubmit} className="space-y-4 text-left">
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-yearly-year`} className="text-xs font-bold text-stone-500">Year</label>
                <input
                  id={`${fieldId}-yearly-year`}
                  type="number"
                  required
                  value={yearlyForm.year}
                  onChange={(e) => setYearlyForm({ ...yearlyForm, year: e.target.value })}
                  placeholder="e.g. 2025"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-yearly-first`} className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><PlaceMedal place={1} />1st Place</label>
                <input
                  id={`${fieldId}-yearly-first`}
                  type="text"
                  required
                  value={yearlyForm.first}
                  onChange={(e) => setYearlyForm({ ...yearlyForm, first: e.target.value })}
                  placeholder="e.g. Nandakumar"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-yearly-second`} className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><PlaceMedal place={2} />2nd Place</label>
                <input
                  id={`${fieldId}-yearly-second`}
                  type="text"
                  required
                  value={yearlyForm.second}
                  onChange={(e) => setYearlyForm({ ...yearlyForm, second: e.target.value })}
                  placeholder="e.g. Satan's Hideout"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-yearly-third`} className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><PlaceMedal place={3} />3rd Place</label>
                <input
                  id={`${fieldId}-yearly-third`}
                  type="text"
                  required
                  value={yearlyForm.third}
                  onChange={(e) => setYearlyForm({ ...yearlyForm, third: e.target.value })}
                  placeholder="e.g. Bongaon"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsYearlyModalOpen(false)}
                  className="w-1/2 border border-stone-300 hover:bg-stone-50 text-stone-700 py-2.5 rounded-sm transition font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-laal-600 hover:bg-laal-700 text-white py-2.5 rounded-sm transition font-semibold cursor-pointer"
                >
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JAQPL Modal */}
      {isJaqplModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div
            ref={jaqplRef}
            {...jaqplProps}
            aria-labelledby={`${fieldId}-jaqpl-title`}
            className="bg-white rounded-md shadow-xl w-full max-w-md p-6 border border-stone-200 space-y-4 outline-none"
          >
            <h3 id={`${fieldId}-jaqpl-title`} className="text-lg font-bold text-stone-900">
              {editingJaqpl ? "Edit JAQPL Result" : "Add JAQPL Result"}
            </h3>

            <form onSubmit={handleJaqplSubmit} className="space-y-4 text-left">
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-jaqpl-year`} className="text-xs font-bold text-stone-500">Year</label>
                <input
                  id={`${fieldId}-jaqpl-year`}
                  type="number"
                  required
                  value={jaqplForm.year}
                  onChange={(e) => setJaqplForm({ ...jaqplForm, year: e.target.value })}
                  placeholder="e.g. 2026"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-jaqpl-champion`} className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><Crown aria-hidden="true" className="h-4 w-4 shrink-0 text-zari-500" />Champion</label>
                <input
                  id={`${fieldId}-jaqpl-champion`}
                  type="text"
                  required
                  value={jaqplForm.champion}
                  onChange={(e) => setJaqplForm({ ...jaqplForm, champion: e.target.value })}
                  placeholder="e.g. Satan's Hideout"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`${fieldId}-jaqpl-runner-up`} className="flex items-center gap-1.5 text-xs font-bold text-stone-500"><PlaceMedal place={2} />Runner-up</label>
                <input
                  id={`${fieldId}-jaqpl-runner-up`}
                  type="text"
                  required
                  value={jaqplForm.runner_up}
                  onChange={(e) => setJaqplForm({ ...jaqplForm, runner_up: e.target.value })}
                  placeholder="e.g. Night Dementors"
                  className="w-full rounded-sm border border-field p-2.5 text-base sm:text-sm focus:border-laal-500 focus:ring-1 focus:ring-laal-500 focus:outline-hidden bg-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJaqplModalOpen(false)}
                  className="w-1/2 border border-stone-300 hover:bg-stone-50 text-stone-700 py-2.5 rounded-sm transition font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-laal-600 hover:bg-laal-700 text-white py-2.5 rounded-sm transition font-semibold cursor-pointer"
                >
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

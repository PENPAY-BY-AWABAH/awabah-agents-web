/* eslint-disable @typescript-eslint/no-explicit-any */
import BaseModal from "@/app/components/baseModal";
import BaseSelect from "@/app/components/baseSelect";
import { ItemProps, SignUpProps, StateLGAProp } from "@/app/includes/types";
import useHttpHook from "@/app/includes/useHttpHook";
import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";

interface StateModalProps {
  onClose: () => void;
  save: (formData: SignUpProps) => void;
  formData: SignUpProps;
}

const StateModal = ({ onClose, save, formData }: StateModalProps) => {
  const [stateForm, setStateForm] = useState<SignUpProps>(formData);
  const [listOfStates, setListOfStates] = useState<StateLGAProp[]>([]);
  const [listOfLGA, setListOfLGA] = useState<any[]>([]);
  const { GetListOfStates } = useHttpHook();

  /* eslint-disable react-hooks/exhaustive-deps -- mounted-only: fetch states once and match against the current formData snapshot; re-running on formData change would refetch unnecessarily */
  useEffect(() => {
    let active = true;

    GetListOfStates().then((res) => {
      if (!active || !res?.status) return;

      const states: StateLGAProp[] = res.data ?? [];
      setListOfStates(states);

      if (states.length === 0) return;

      const matchedState =
        states.find(
          (s) => s.Code === formData.stateCode || s.StateName === formData.stateName
        ) ?? states[0];

      const lgas = matchedState.lgas ?? [];
      setListOfLGA(lgas);

      setStateForm((prev) => ({
        ...prev,
        stateName: matchedState.StateName,
        stateCode: matchedState.Code,
        lgaCode:
          prev.stateCode === matchedState.Code ? prev.lgaCode : "",
        lgaName:
          prev.stateCode === matchedState.Code ? prev.lgaName : "",
      }));
    });

    return () => {
      active = false;
    };
  }, []);

  const handleStateChange = (title: string, code?: string) => {
    const selectedState = listOfStates.find(
      (s) => s.StateName === title || s.Code === code
    );
    const nextLgas = selectedState?.lgas ?? [];

    setListOfLGA(nextLgas);
    setStateForm((prev) => ({
      ...prev,
      stateCode: selectedState?.Code ?? code ?? "",
      stateName: selectedState?.StateName ?? title ?? "",
      lgaCode: "",
      lgaName: "",
    }));
  };

  const handleLgaChange = (name?: string, value?: string) => {
    setStateForm((prev) => ({
      ...prev,
      lgaCode: value ?? "",
      lgaName: name ?? "",
    }));
  };

  const handleSaveLocationModal = () => {
    if (stateForm.stateCode && stateForm.lgaCode) {
      save({
        ...stateForm,
        stateCode: stateForm.stateCode,
        stateName: stateForm.stateName,
        lgaCode: stateForm.lgaCode,
        lgaName: stateForm.lgaName,
      });
    }
  };

  const isValid = Boolean(stateForm?.stateCode && stateForm?.lgaCode);

  return (
    <BaseModal
      onClose={onClose}
      slideUp={true}
      slideUpOnMobile={true}
      type="sm"
      bodyClass="top-[23%] "
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#00965E] flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h2 id="location-modal-title" className="text-base font-bold text-slate-900">
              Select State &amp; LGA
            </h2>
            <p className="text-[11px] text-slate-500">
              Choose your State and Local Government Area
            </p>
          </div>
        </div>
      }
    >
      <div className="w-full">
        {/* Modal Body */}
        <div className="">
          {/* State Dropdown */}
          <div>
            <BaseSelect
              custom
              left
              list={
                listOfStates.map((a: any) => ({
                  title: a.StateName,
                  name: a.StateName,
                  value: a.StateName,
                  code: a.Code,
                })) as unknown as ItemProps[]
              }
              name="stateName"
              required
              onValueChange={({ title, code }) => handleStateChange(title, code)}
              value={stateForm?.stateName ?? ""}
              placeholder="Select a state"
              label="State"
            />
          </div>

          {/* LGA Dropdown */}
          <div>
            <BaseSelect
              disabled={!stateForm?.stateCode}
              custom
              left
              list={
                listOfLGA.map((a: any) => ({
                  title: a.name,
                  name: a.name,
                  value: a.Code,
                })) as unknown as ItemProps[]
              }
              name="lgaName"
              required
              onValueChange={({ name, value }) => handleLgaChange(name, value)}
              value={stateForm?.lgaName ?? ""}
              placeholder="Select a Local government area"
              label="Local Government Area"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100  flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg  text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={handleSaveLocationModal}
            className={`px-4 py-2 rounded-lg ${
              isValid
                ? "bg-[#00965E] hover:bg-[#008251] cursor-pointer"
                : "bg-[#8b8b8b] cursor-not-allowed"
            } text-white text-xs font-semibold shadow-xs transition-colors`}
          >
            Confirm Location
          </button>
        </div>
      </div>
    </BaseModal>
  );
};

export default StateModal;
"use client";

import BaseModal from "@/app/components/baseModal";
import { Users2Icon } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { BaseLoader } from "@/app/components/baseLoader";
import useHttpHook from "@/app/includes/useHttpHook";
import { CONSTANT } from "@/app/includes/constants";
import BaseButton from "@/app/components/baseButton";
import { ItemProps, SignUpProps } from "@/app/includes/types";
import BaseSelect from "@/app/components/baseSelect";
import BaseInput from "@/app/components/baseInput";

interface NextOfKinFormProp {
  formData: SignUpProps;
  onSave: (data: SignUpProps) => void;
  onClose: () => void;
}

const RELATIONSHIPS = [
  "AUNTY",
  "BROTHER",
  "BROTHER-IN-LAW",
  "COUSIN",
  "DAUGHTER",
  "DAUGHTER-IN-LAW",
  "FATHER",
  "FATHER-IN-LAW",
  "FIANCE",
  "FIANCEE",
  "GRANDFATHER",
  "GRANDDAUGHTER",
  "GRANDMOTHER",
  "GRANDSON",
  "HUSBAND",
  "MOTHER",
  "MOTHER-IN-LAW",
  "NEPHEW",
  "NIECE",
  "SISTER",
  "SISTER-IN-LAW",
  "SON",
  "SON-IN-LAW",
  "SPOUSE",
  "UNCLE",
  "WIFE",
  "GUARDIAN",
  "FRIEND",
  "RELATIVES",
] as const;

const UNISEX_RELATIONSHIPS = new Set([
  "COUSIN",
  "SPOUSE",
  "GUARDIAN",
  "FRIEND",
  "RELATIVES",
]);

const MALE_RELATIONSHIPS = new Set([
  "BROTHER",
  "BROTHER-IN-LAW",
  "FATHER",
  "FATHER-IN-LAW",
  "FIANCE",
  "GRANDFATHER",
  "GRANDSON",
  "HUSBAND",
  "NEPHEW",
  "SON",
  "SON-IN-LAW",
  "UNCLE",
]);

function getInitialFormData(formData: SignUpProps): SignUpProps {
  try {
    const saved = localStorage.getItem(CONSTANT.LocalStore.nextOfKin);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<SignUpProps>;
      return { ...formData, ...parsed };
    }
  } catch {
    // Ignore malformed localStorage entries
  }
  return formData;
}

function inferGenderFromRelationship(
  relationship: string,
  currentGender?: string
): string {
  const rel = relationship.trim().toUpperCase();
  if (!rel) return "";
  if (UNISEX_RELATIONSHIPS.has(rel)) return currentGender ?? "";
  if (MALE_RELATIONSHIPS.has(rel)) return "MALE";
  return "FEMALE";
}

const NextOfKinForm = ({ formData, onClose, onSave }: NextOfKinFormProp) => {
  const { handleNextOfKin, loading } = useHttpHook();
  const [nextFormData, setNextFormData] = useState<SignUpProps>(formData)

  const normalizedRelationship = (nextFormData.nextOfKinRelationShip ?? "")
    .trim()
    .toUpperCase();

  const isUnisex =
    normalizedRelationship.length > 0 &&
    UNISEX_RELATIONSHIPS.has(normalizedRelationship);

  const handleRelationshipChange = (selected: ItemProps) => {
    const rel = (selected.title ?? "").trim().toUpperCase();
    setNextFormData((prev) => ({
      ...prev,
      nextOfKinRelationShip: rel,
      nextOfKinGender: inferGenderFromRelationship(rel, prev.nextOfKinGender),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const mergedData: SignUpProps = {
      ...formData,
      ...nextFormData,
    };

    const requestPayload = {
      ...mergedData,
      minor: mergedData.userIsMinor ? 1 : 0,
      trackingId: formData.nin,
    };

    const res = await handleNextOfKin(requestPayload);
    if (res?.status) {
      onSave(mergedData);
      try {
        localStorage.setItem(
          CONSTANT.LocalStore.nextOfKin,
          JSON.stringify(mergedData)
        );
      } catch {
        // Ignore storage quota errors
      }
      onClose();
    }
  };

  const relationshipOptions = useMemo(
    () =>
      RELATIONSHIPS.map((item) => ({
        title: item,
        description: item,
      })) as unknown as ItemProps[],
    []
  );

  const genderOptions = useMemo(
    () =>
      [
        { title: "MALE", description: "Male" },
        { title: "FEMALE", description: "Female" },
      ] as unknown as ItemProps[],
    []
  );

  return (
    <BaseModal
      slideUp
      slideUpOnMobile
      onClose={onClose}
      bodyClass="h-[92vh] top-[10px] rounded-[16px] overflow-hidden flex flex-col"
      title={
        <div className="flex items-start justify-between w-full">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#00965E] flex items-center justify-center">
              <Users2Icon className="w-4 h-4" />
            </div>
            <div className="text-start flex-grow">
              <h2
                id="consent-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Next of Kin Details
              </h2>
              <p className="text-[11px] text-slate-500">
                Provide your next of kin contact information
              </p>
            </div>
          </div>
        </div>
      }
      type="sm"
    >
      <div className="h-[80vh] overflow-y-auto">
        <div>
          <div className="text-[#009668] text-[14px] text-left mt-4">
            Next of kin details
          </div>
          <form onSubmit={handleSubmit}>
            <BaseInput
              type="text"
              name="firstName"
              value={nextFormData.nextOfKinFirstName}
              required
              onValueChange={({ value }) => {
                setNextFormData((prev) => ({
                  ...prev,
                  nextOfKinFirstName: value,
                }));
              }}
              max={40}
              label="First Name"
              placeholder="Enter First Name."
            />
            <BaseInput
              type="text"
              name="lastName"
              value={nextFormData.nextOfKinLastName}
              required
              onValueChange={({ value }) => {
                setNextFormData((prev) => ({
                  ...prev,
                  nextOfKinLastName: value,
                }));
              }}
              max={40}
              label="Last Name"
              placeholder="Enter last name."
            />
            <BaseInput
              type="email"
              name="email"
              value={nextFormData.nextOfKinEmail}
              required
              onValueChange={({ value }) => {
                setNextFormData((prev) => ({
                  ...prev,
                  nextOfKinEmail: value,
                }));
              }}
              max={140}
              label="Email"
              placeholder="Enter Email."
            />
            <BaseInput
              type="text"
              name="phoneNumber"
              value={nextFormData.nextOfKinPhoneNumber}
              required
              onValueChange={({ value }) => {
                setNextFormData((prev) => ({
                  ...prev,
                  nextOfKinPhoneNumber: value,
                }));
              }}
              max={11}
              label="Phone Number"
              placeholder="Enter phone number."
            />
            <div className="text-left">
              <BaseSelect
                name="relationship"
                list={relationshipOptions}
                required
                custom
                onValueChange={handleRelationshipChange}
                label="Relationship"
                placeholder="Select relationship."
                className="mb-5"
                left
                value={nextFormData.nextOfKinRelationShip ?? ""}
              />
            </div>
            <BaseInput
              type="text"
              name="streetName"
              value={nextFormData.nextOfKinStreetName}
              required
              max={150}
              onValueChange={({ value }) => {
                setNextFormData((prev) => ({
                  ...prev,
                  nextOfKinStreetName: value,
                }));
              }}
              label="Street Name"
              placeholder="Enter street Name."
            />
            {isUnisex && (
              <div className="text-left mb-3">
                <BaseSelect
                  name="gender"
                  left
                  list={genderOptions}
                  required
                  custom
                  value={nextFormData.nextOfKinGender ?? ""}
                  onValueChange={(value) => {
                    setNextFormData((prev) => ({
                      ...prev,
                      nextOfKinGender: value.title,
                    }));
                  }}
                  label="Gender"
                  placeholder="Select gender."
                  className="mb-5"
                />
              </div>
            )}
            <div style={{ zIndex: 10 }}>
              <BaseButton text="Next" type="submit" disabled={loading} />
            </div>
          </form>
        </div>
        {loading && <BaseLoader color="green" size="lg" modal />}
      </div>
    </BaseModal>
  );
};

export default NextOfKinForm;
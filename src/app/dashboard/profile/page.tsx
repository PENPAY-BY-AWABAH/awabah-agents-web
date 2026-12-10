"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { User2 } from "lucide-react";
import { ApprovedIcon, PendingIcon } from "../components/users";
import { TabSection } from "./components/Tabs";
import useHttpHook from "@/app/includes/useHttpHook";
import { UserDetails } from "../page";
import { CopyToClipboard } from "@/app/includes/functions";
import { CopyIcon } from "@/app/assets/copy-icon";
import BaseInput from "@/app/components/baseInput";
import BaseButton from "@/app/components/baseButton";
import { ChangePasswordIcon } from "@/app/assets/change-password-icon";
import { ChevronRightIcon } from "@/app/assets/chevron-right";
import { ChangeTransactionPinIcon } from "@/app/assets/change-txt-pin";
import { PasswordModal } from "./components/password-modal";
import { TxtPINModal } from "./components/txt-pin-modal";
import { LogoutModal } from "./components/logout-modal";
import { SaveProfileModal } from "./components/save-profile-modal";
import BaseSelect from "@/app/components/baseSelect";
import { ItemProps } from "@/app/includes/types";
import { AvatarSection } from "./components/avatar-section";
import { UserIcon } from "@/app/assets/user-p-icon";

const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT - Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

const STATE_OPTIONS: ItemProps[] = NIGERIAN_STATES.map((state) => ({
  title: state,
  description: state,
})) as unknown as ItemProps[];

const INITIAL_USER_DETAILS: UserDetails = {
  firstName: "",
  lastName: "",
  agentId: "",
  phoneNumber: "",
  email: "",
  createdAt: "",
  activated: "",
  accountType: "",
  rsaNumber: "",
  avatar: "",
  address: "",
  state: "",
  fullName: "",
};

const formatPhoneNumber = (phone?: string | number) =>
  phone ? String(phone).replace("+234", "0") : "";

const formatFullName = (firstName?: string, lastName?: string) =>
  [firstName, lastName].filter(Boolean).join(" ").trim();

const Page = () => {
  const { getAgentProfile } = useHttpHook();

  const [formData, setFormData] = useState<UserDetails>(INITIAL_USER_DETAILS);
  const [details, setDetails] = useState<UserDetails>(INITIAL_USER_DETAILS);

  const [showPasswordChange, setShowPasswordChange] = useState<boolean>(false);
  const [showLogin, setShowLogin] = useState<boolean>(false);
  const [showSaveProfile, setShowSaveProfile] = useState<boolean>(false);
  const [showTransactionPINChange, setShowTransactionPINChange] =
    useState<boolean>(false);

  const GetProfile = useCallback(() => {
    getAgentProfile().then((res) => {
      if (res?.status && res?.data) {
        const normalized: UserDetails = {
          ...res.data,
          fullName: formatFullName(res.data.firstName, res.data.lastName),
          phoneNumber: formatPhoneNumber(res.data.phoneNumber),
        };
        setDetails(normalized);
        setFormData(normalized);
      }
    });
  }, [getAgentProfile]);

  useEffect(() => {
    GetProfile();
  }, [GetProfile]);

  const ifChanges =
    details.fullName !== formData.fullName ||
    details.phoneNumber !== formData.phoneNumber ||
    details.address !== formData.address ||
    details.state !== formData.state;

  const handleUpdateProfile = (e: FormEvent) => {
    e.preventDefault();
    if (ifChanges) {
      setShowSaveProfile(true);
    }
  };

  const displayName = formatFullName(details.firstName, details.lastName);

  return (
    <div>
      <div className="flex items-center gap-3">
        <UserIcon />
        <h1 className="text-[20px] font-medium lg:text-[32px]">Profile</h1>
      </div>

      {/* Header / Agent Summary */}
      <div className="bg-[#C4C4C426] p-[16px] lg:p-[30px] rounded-[15px] my-[16px] lg:my-[20px]">
        <div className="flex items-center gap-3 lg:gap-5">
          <AvatarSection details={details} onReloadProfile={GetProfile} />

          <div className="flex-grow text-[14px] lg:text-[16px]">
            <div className="text-[#000000]">
              <span className="hidden lg:inline">Agent Name: </span>
              <span className="font-bold">{displayName}</span>
            </div>

            <div className="text-[#000000] mt-[5px] flex items-center gap-1.5">
              <span className="hidden lg:inline">Agent ID:</span>
              <span className="font-bold">{details.agentId}</span>
              <button
                type="button"
                aria-label="Copy Agent ID"
                onClick={() => CopyToClipboard(String(details?.agentId ?? ""))}
                className="cursor-pointer inline-flex items-center ml-1"
              >
                <CopyIcon />
              </button>
            </div>

            <div className="flex mt-[5px] text-[#000000] items-center gap-1.5">
              <span>Status Badge:</span>
              {String(details?.activated) === "1" ? (
                <div className="flex text-[10px] gap-1 items-center bg-[#00A55826] text-[#00A558] rounded-[30px] px-2 py-1">
                  <ApprovedIcon />
                  <span>Approved</span>
                </div>
              ) : (
                <div className="flex text-[10px] gap-1 items-center bg-[#F4900C26] text-[#F4900C] rounded-[30px] px-2 py-1">
                  <PendingIcon />
                  <span>Pending</span>
                </div>
              )}
            </div>

            {details?.accountType && (
              <div className="flex mt-[5px] gap-1">
                <div className="flex text-[10px] gap-1 items-center bg-[#a5000026] text-[#a50000] rounded-[30px] px-2 py-1">
                  <User2 size={13} />
                  <span>{details.accountType}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Performance Overview */}
      <div className="bg-[#C4C4C426] p-[15px] rounded-[15px] my-[20px]">
        <div className="text-[18px] font-medium lg:text-[24px]">
          Performance Overview
        </div>
        <TabSection />
      </div>

      {/* Personal Information Form */}
      <div className="bg-[#C4C4C426] p-[15px] rounded-[15px] my-[20px]">
        <div className="text-[18px] font-medium lg:text-[24px]">
          Personal Information
        </div>
        <form onSubmit={handleUpdateProfile}>
          <BaseInput
            type="text"
            name="fullName"
            value={formData.fullName}
            required
            onValueChange={({ value }) => {
              setFormData((prev) => ({
                ...prev,
                fullName: value,
              }));
            }}
            max={80}
            label="Full Name"
            placeholder="Enter full name."
          />

          <BaseInput
            type="text"
            name="phoneNumber"
            value={formData.phoneNumber}
            required
            onValueChange={({ value }) => {
              setFormData((prev) => ({
                ...prev,
                phoneNumber: value,
              }));
            }}
            max={11}
            label="Phone Number"
            placeholder="Enter phone number."
          />

          <BaseInput
            type="text"
            name="email"
            disabled
            value={formData.email}
            onValueChange={({ value }) => {
              setFormData((prev) => ({
                ...prev,
                email: value,
              }));
            }}
            max={140}
            label="Email"
            placeholder="Enter Email."
          />

          <BaseInput
            required
            type="text"
            name="location"
            value={formData.address}
            onValueChange={({ value }) => {
              setFormData((prev) => ({
                ...prev,
                address: value,
              }));
            }}
            max={120}
            label="Address"
            placeholder="Address"
          />

          <div className="w-[230px] mb-5 text-left">
            <BaseSelect
              value={formData.state ?? ""}
              required
              list={STATE_OPTIONS}
              custom
              name="state"
              onValueChange={(value) => {
                setFormData((prev) => ({
                  ...prev,
                  state: value.title,
                }));
              }}
              label="State"
              placeholder="State"
            />
          </div>

          <div className="w-[150px] mb-[20px]">
            <BaseButton
              disabled={!ifChanges}
              text={ifChanges ? "Save Changes" : "Edit Profile"}
              type="submit"
              white={!ifChanges}
            />
          </div>
        </form>
      </div>

      {/* Security */}
      <div className="bg-[#C4C4C426] p-[15px] rounded-[15px] my-[20px]">
        <div className="text-[24px]">Security</div>
        <div>
          <button
            type="button"
            onClick={() => setShowPasswordChange(true)}
            className="flex items-center gap-3 p-2 bg-white rounded-[12px] shadow-[0.5px] w-full mt-4 cursor-pointer"
          >
            <div className="flex flex-grow items-center gap-3">
              <ChangePasswordIcon />
              <span className="text-[16px] text-[#000000A6]">
                Change Password
              </span>
            </div>
            <ChevronRightIcon />
          </button>

          <button
            type="button"
            onClick={() => setShowTransactionPINChange(true)}
            className="flex items-center gap-3 p-2 bg-white rounded-[12px] shadow-[0.5px] w-full mt-4 cursor-pointer"
          >
            <div className="flex flex-grow items-center gap-3">
              <ChangeTransactionPinIcon />
              <span className="text-[16px] text-[#000000A6]">
                Change Transaction PIN
              </span>
            </div>
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      {/* Log Out */}
      <div className="bg-[#C4C4C426] p-[15px] rounded-[15px] my-[20px] mb-[120px]">
        <div className="text-[24px]">Log Out</div>
        <div className="w-[150px] mt-[20px]">
          <button
            type="button"
            className="w-full h-[40px] bg-[#FF4D4F] text-white rounded-[12px] shadow-[0.5px] cursor-pointer"
            onClick={() => setShowLogin(true)}
          >
            Logout
          </button>
        </div>
        <div className="text-[16px] text-[#000000A6] mt-[20px]">
          You’ll need your login details to sign in again.
        </div>
      </div>

      {showPasswordChange && (
        <PasswordModal
          details={details}
          onClose={() => setShowPasswordChange(false)}
        />
      )}
      {showTransactionPINChange && (
        <TxtPINModal
          details={details}
          onClose={() => setShowTransactionPINChange(false)}
        />
      )}
      {showLogin && (
        <LogoutModal
          onClose={() => setShowLogin(false)}
          details={details}
        />
      )}
      {showSaveProfile && (
        <SaveProfileModal
          onClose={() => setShowSaveProfile(false)}
          details={formData}
        />
      )}
    </div>
  );
};

export default Page;
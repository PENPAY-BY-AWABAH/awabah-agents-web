"use client";
/* eslint-disable @next/next/no-img-element */

import BaseModal from "@/app/components/baseModal";
import { CheckSquare, ShieldCheck, Square } from "lucide-react";
import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import moment from "moment";
import { BaseLoader } from "@/app/components/baseLoader";
import { SignUpProps } from "@/app/includes/types";
import { htmlToPdfBlob } from "@/app/includes/functions";

interface ConsentFormProps {
  formData: SignUpProps;
  onClose: () => void;
  onSave: (path: string,base64:string, file: File) => void;
}

const R2_PUBLIC_BASE_URL =
  "https://pub-29983edc20e94bc3b1a81705aa08f9d5.r2.dev";

function canvasToFile(canvas: HTMLCanvasElement, fileName: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to convert canvas to image blob"));
        return;
      }
      const file = new File([blob], fileName, {
        type: blob.type || "image/png",
        lastModified: Date.now(),
      });
      resolve(file);
    }, "image/png");
  });
}

export default function ConsentFormModal({
  onSave,
  formData,
  onClose,
}: ConsentFormProps) {
  const [accepted, setAccepted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const divRef = useRef<HTMLDivElement>(null);

  const captureConsent = async (): Promise<{ key: string;base64:string, file: File } | null> => {
    if (!divRef.current) return null;

    const canvas = await html2canvas(divRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    const trackingId = `consent-form-${formData?.nin || "unknown"}`;
    const file = await canvasToFile(canvas, `${trackingId}.png`);

    const base64String = canvas.toDataURL("image/png");
    const base64Data = base64String.includes(",")
      ? base64String.split(",")[1]
      : base64String;

    const body = new FormData();
    body.append("trackingId", trackingId);
    body.append("base64", base64Data);
    body.append("file", file);

    const uploadRes = await fetch("/api/upload-consent", {
      method: "POST",
      body,
    });

    if (!uploadRes.ok) {
      throw new Error("Upload request failed");
    }

    const upload = await uploadRes.json();
    if (!upload?.status || !upload?.data?.key) {
      return null;
    }
    const pdfFile = await htmlToPdfBlob(divRef.current,{});
    return {
      key: String(upload.data.key),
      file:pdfFile,
      base64:base64Data
    };
  };

  const handleSaveConsent = async () => {
    if (!accepted || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await captureConsent();
      if (!result) {
        setErrorMsg("Failed to upload consent form. Please try again.");
        return;
      }

      const cleanKey = result.key.replace(/^\/+/, "");
      const fullUrl = `${R2_PUBLIC_BASE_URL}/${cleanKey}`;
      onSave(fullUrl,result.base64, result.file);
    } catch {
      setErrorMsg("An error occurred while saving your consent form.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      slideUp
      slideUpOnMobile
      onClose={onClose}
      bodyClass="top-[10px] rounded-[16px] flex flex-col p-0"
      title={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#00965E] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="consent-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Identity &amp; Pension Enrollment Consent
              </h2>
              <p className="text-[11px] text-slate-500">
                Nigeria Data Protection Act (NDPA) &amp; PenCom Compliance
              </p>
            </div>
          </div>
        </div>
      }
      type="md"
    >
      <div className="flex-1 overflow-scroll h-[90vh] border-t border-slate-100">
        <style>{`
          .page {
            margin: 0 auto;
            background: #ffffff;
            padding:0px;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #003366;
            padding-bottom: 20px;
          }

          .header .org {
            font-size: 18px;
            font-weight: bold;
            color: #003366;
            text-transform: uppercase;
            letter-spacing: 1px;
          }

          .header .plan {
            font-size: 14px;
            color: #444;
            margin-top: 4px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .header .form-title {
            font-size: 20px;
            font-weight: bold;
            color: #1a1a1a;
            margin-top: 12px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }

          .section {
            margin-bottom: 24px;
            text-align: left;
          }

          .section-title {
            font-size: 14px;
            font-weight: bold;
            color: #003366;
            margin-bottom: 10px;
            text-transform: uppercase;
            letter-spacing: 0.4px;
          }

          .section p {
            font-size: 13.5px;
            line-height: 1.75;
            color: #333;
            margin-bottom: 6px;
          }

          ul.data-list {
            list-style: none;
            padding-left: 0;
            margin: 6px 0;
          }

          ul.data-list li {
            font-size: 13.5px;
            line-height: 1.75;
            color: #333;
            padding-left: 16px;
            position: relative;
          }

          ul.data-list li::before {
            content: "•";
            color: #003366;
            position: absolute;
            left: 0;
          }

          .signature-section {
            margin-top: 30px;
            border-top: 2px solid #003366;
            padding-top: 20px;
          }

          .signature-section .section-title {
            margin-bottom: 20px;
            text-align: left;
          }

          .field {
            display: flex;
            align-items: flex-end;
            margin-bottom: 20px;
            gap: 10px;
          }

          .field label {
            font-size: 13.5px;
            font-weight: bold;
            color: #333;
            white-space: nowrap;
            min-width: 180px;
          }

          .field .line {
            flex: 1;
            border-bottom: 1px solid #555;
            min-height: 24px;
            padding-bottom: 2px;
          }

          .signature-img {
            max-height: 56px;
            width: auto;
            object-fit: contain;
            display: block;
          }

          @media print {
            body { background: white; padding: 0; }
            .page { box-shadow: none; border: none; padding: 40px; }
          }

          @media (max-width: 600px) {
            .page { padding: 30px 20px; }
          }
        `}</style>

        {/* Document snapshot target (excludes interactive controls) */}
        <div ref={divRef} className="page">
          <div className="header">
            <div className="org">National Pension Commission</div>
            <div className="plan">Personal Pension Plan (PPP)</div>
            <div className="form-title">Data Subject Consent Form</div>
          </div>

          <div className="section">
            <div className="section-title">1. Purpose</div>
            <p>
              This form authorizes the National Pension Commission (PenCom),
              Pension Fund Administrators (PFAs), Pension Fund Custodians (PFCs)
              and Accredited Pension Agents (APAs) to collect and process your
              personal data for participation in the Personal Pension Plan (PPP)
              in compliance with the Nigeria Data Protection Act (NDPA) 2023, the
              Pension Reform Act (PRA) 2014, and PenCom&apos;s PPP Guidelines.
            </p>
          </div>

          <div className="section">
            <div className="section-title">2. Personal Data Collected</div>
            <ul className="data-list">
              <li>
                Name, Date of Birth, Gender, National Identification Number
                (NIN)
              </li>
              <li>Phone Number, Email Address, Contact Address</li>
              <li>Bank Account Details &amp; Contribution/Transaction Records</li>
              <li>KYC/Verification Information (e.g., BVN)</li>
              <li>Any additional data required for PPP operations</li>
            </ul>
          </div>

          <div className="section">
            <div className="section-title">3. Purpose of Processing</div>
            <p>Your data will be used for:</p>
            <ul className="data-list">
              <li>PPP registration, onboarding, and identity verification</li>
              <li>
                Managing contributions, contingent withdrawals, and retirement
                benefits
              </li>
              <li>Customer service, notifications, and RSA statements</li>
              <li>Compliance with PenCom regulations, NDPA 2023</li>
              <li>Any PPP-related operational or contractual obligation</li>
            </ul>
          </div>

          <div className="section">
            <div className="section-title">4. Data Sharing &amp; Disclosure</div>
            <ul className="data-list">
              <li>
                Your data may be shared with PFAs, PFCs, APAs (with controlled
                access only)
              </li>
              <li>
                APAs cannot store or export your personal data independently and
                may access it only through PFA-approved systems.
              </li>
            </ul>
          </div>

          <div className="section">
            <div className="section-title">5. Your Data Rights</div>
            <p>Under NDPA 2023, you have the right to:</p>
            <ul className="data-list">
              <li>Access and correct your personal data</li>
              <li>
                Withdraw consent at any time (without affecting earlier lawful
                processing)
              </li>
              <li>Request deletion where legally applicable</li>
              <li>
                Lodge complaints with the Nigeria Data Protection Commission
                (NDPC)
              </li>
            </ul>
          </div>

          <div className="section">
            <div className="section-title">6. Consent Declaration</div>
            <p>
              I / On behalf of, {formData?.firstName} {formData?.lastName},
            </p>
            <p style={{ marginTop: 12 }}>
              hereby voluntarily consent to the collection, use, processing, and
              lawful transfer of my personal data / My child or ward by PenCom,
              PFAs, PFCs, and APAs strictly for the purposes stated above and in
              accordance with applicable laws and regulations.
            </p>
            <p style={{ marginTop: 12 }}>
              I acknowledge that I understand my data rights / rights of my child
              or ward and authorize any person or entity holding relevant
              information about me to release such information to PenCom for
              PPP-related verification or processing.
            </p>
          </div>

          <div className="signature-section text-start">
            <div className="section-title">7. Signature</div>

            <div className="field">
              <label>Signature:</label>
              <div className="line">
                {formData?.signatureUrl ? (
                  <img
                    src={formData.signatureUrl}
                    alt="Applicant signature"
                    crossOrigin="anonymous"
                    className="signature-img"
                  />
                ) : null}
              </div>
            </div>
            <div className="field">
              <label>Full Name:</label>
              <div className="line">
                {formData?.firstName} {formData?.lastName}
              </div>
            </div>
            <div className="field">
              <label>Phone Number:</label>
              <div className="line">{formData?.phoneNumber}</div>
            </div>
            <div className="field">
              <label>Email Address:</label>
              <div className="line">{formData?.email}</div>
            </div>
            <div className="field">
              <label>Date:</label>
              <div className="line">
                {moment().format("Do MMMM, YYYY h:mm A")}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive acknowledgement */}
        <div className="px-0 pb-5">
          <button
            type="button"
            onClick={() => setAccepted((prev) => !prev)}
            className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/80 flex items-start gap-3 text-left transition-colors cursor-pointer"
          >
            {accepted ? (
              <CheckSquare className="w-5 h-5 text-[#00965E] shrink-0 mt-0.5" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
            )}
            <span className="text-xs font-medium text-slate-800">
              I have read, understood, and agree to the Identity Verification
              &amp; Pension Enrollment Consent terms stated above.
            </span>
          </button>

          {errorMsg && (
            <p className="mt-2 text-xs font-medium text-red-600">{errorMsg}</p>
          )}
        </div>

        <div className="px-6 py-4 border-t mb-[120px] border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!accepted || submitting}
            onClick={handleSaveConsent}
            className="px-4 py-2 rounded-lg bg-[#00965E] hover:bg-[#008251] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Uploading..." : "Accept & Continue"}
          </button>
        </div>

        {submitting && <BaseLoader modal size={"md"} color={"green"} />}
      </div>
    </BaseModal>
  );
}
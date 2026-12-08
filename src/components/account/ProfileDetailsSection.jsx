import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
} from "lucide-react";
import apiClient, { ENDPOINTS } from "../../utils/client";
import { focusRing } from "../../utils/theme";
import { extractDrfErrors, resolveMediaUrl } from "./accountUtils";


export default function ProfileDetailsSection({
  userId,
  personalInfo,
  savedPersonalInfo,
  avatarFile,
  profileError,
  isHydrating,
  onChangePersonalInfo,
  onAvatarChange,
  onClearAvatarPreview,
  onProfileSaved,
  onProfileError,
  showToast,
}) {
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const inputBaseClass = `w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-4 py-3 text-sm font-medium text-white transition-all focus:border-[#FFB400] focus:outline-none ${focusRing}`;
  const readOnlyInputClass =
    "w-full rounded-xl border border-white/10 bg-[#181818] px-4 py-3 text-sm font-medium text-white/65 cursor-not-allowed";

  const handleCancel = () => {
    onClearAvatarPreview();
    onChangePersonalInfo(savedPersonalInfo);
    onProfileError("");
    setProfileFieldErrors({});
    showToast("Changes discarded.");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!userId) return;

    setIsSavingProfile(true);
    onProfileError("");
    setProfileFieldErrors({});

    try {
      let response;
      if (avatarFile) {
        const formData = new FormData();
        formData.append("address", personalInfo.address.trim());
        formData.append("city", personalInfo.city.trim());
        formData.append("state", personalInfo.state.trim());
        formData.append("country", personalInfo.country.trim());
        if (personalInfo.username?.trim()) {
          formData.append("username", personalInfo.username.trim());
        }
        formData.append("profile_image", avatarFile);

        response = await apiClient.patch(ENDPOINTS.USER_PROFILE(userId), formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        const payload = {
          address: personalInfo.address.trim(),
          city: personalInfo.city.trim(),
          state: personalInfo.state.trim(),
          country: personalInfo.country.trim(),
        };
        if (personalInfo.username?.trim()) {
          payload.username = personalInfo.username.trim();
        }
        response = await apiClient.patch(ENDPOINTS.USER_PROFILE(userId), payload);
      }

      const data = response?.data || {};
      const nextAvatarUrl =
        data.profile_image !== undefined
          ? resolveMediaUrl(data.profile_image)
          : personalInfo.avatarUrl;

      onClearAvatarPreview();

      const updatedProfile = {
        ...personalInfo,
        address: data.address ?? personalInfo.address.trim(),
        city: data.city ?? personalInfo.city.trim(),
        state: data.state ?? personalInfo.state.trim(),
        country: data.country ?? personalInfo.country.trim(),
        username: data.username ?? personalInfo.username,
        avatarUrl: nextAvatarUrl,
      };

      onProfileSaved(updatedProfile);
      showToast("Personal profile details saved.");
    } catch (err) {
      const { generalError, fieldErrors } = extractDrfErrors(
        err,
        "Unable to update profile details. Please check your entries."
      );
      onProfileError(generalError);
      setProfileFieldErrors(fieldErrors);
      showToast(generalError, "error");
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-md">
      <div className="border-b border-white/10 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">
            Personal Details &amp; Contact
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-white/60">
            Update your residential location and profile photograph. Identity fields below reflect
            your verified registration record.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 size={13} />
          Verified Account
        </span>
      </div>

      {isHydrating ? (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
          </div>
          <div className="h-12 animate-pulse rounded-xl bg-white/5" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
            <div className="h-12 animate-pulse rounded-xl bg-white/5" />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-6 space-y-6">
          {profileError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-400"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          {/* Row 1: First Name & Last Name (Read-only per UserProfileSerializer) */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                First Name
              </label>
              <input
                type="text"
                readOnly
                value={personalInfo.firstName}
                placeholder="—"
                className={readOnlyInputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                Last Name
              </label>
              <input
                type="text"
                readOnly
                value={personalInfo.lastName}
                placeholder="—"
                className={readOnlyInputClass}
              />
            </div>
          </div>

          {/* Row 2: Email & Phone */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  readOnly
                  value={personalInfo.email}
                  className={`${readOnlyInputClass} pl-11`}
                />
                <Mail
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-white/45">
                Primary sign-in address for tracking and digital receipts.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                Primary Phone / WhatsApp
              </label>
              <div className="relative">
                <input
                  type="tel"
                  readOnly
                  value={personalInfo.phone}
                  placeholder="—"
                  className={`${readOnlyInputClass} pl-11`}
                />
                <Phone
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />
              </div>
            </div>
          </div>

          {/* Row 3: Gender & Profile Photo */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                Gender
              </label>
              <select
                disabled
                value={personalInfo.gender}
                className={`${readOnlyInputClass} appearance-none`}
              >
                <option value="">Not specified</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHERS">Others</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70">
                Profile Photo
              </label>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="avatar-upload-inline"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1C1C1C] px-4 py-3 text-xs font-semibold text-white hover:border-[#FFB400] hover:text-[#FFB400] transition-colors cursor-pointer"
                >
                  <Camera size={15} />
                  <span>
                    {avatarFile ? avatarFile.name : "Choose new photograph (max 5MB)"}
                  </span>
                  <input
                    id="avatar-upload-inline"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onAvatarChange}
                  />
                </label>
              </div>
              {profileFieldErrors.profile_image && (
                <p className="mt-1 text-xs text-red-400">{profileFieldErrors.profile_image}</p>
              )}
            </div>
          </div>

          {/* Row 4: Editable Residential Address, City, State, Country */}
          <div className="space-y-4 pt-2 border-t border-white/10">
            <div>
              <label
                htmlFor="profile-address"
                className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70"
              >
                Primary Residential Address
              </label>
              <div className="relative">
                <input
                  id="profile-address"
                  type="text"
                  value={personalInfo.address}
                  onChange={(e) =>
                    onChangePersonalInfo({ ...personalInfo, address: e.target.value })
                  }
                  placeholder="Enter your street address"
                  className={`${inputBaseClass} pl-11`}
                />
                <MapPin
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                />
              </div>
              {profileFieldErrors.address && (
                <p className="mt-1 text-xs text-red-400">{profileFieldErrors.address}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="profile-city"
                  className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70"
                >
                  City / District
                </label>
                <input
                  id="profile-city"
                  type="text"
                  value={personalInfo.city}
                  onChange={(e) =>
                    onChangePersonalInfo({ ...personalInfo, city: e.target.value })
                  }
                  placeholder="e.g. Lekki"
                  className={inputBaseClass}
                />
                {profileFieldErrors.city && (
                  <p className="mt-1 text-xs text-red-400">{profileFieldErrors.city}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-state"
                  className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70"
                >
                  State / Province
                </label>
                <input
                  id="profile-state"
                  type="text"
                  value={personalInfo.state}
                  onChange={(e) =>
                    onChangePersonalInfo({ ...personalInfo, state: e.target.value })
                  }
                  placeholder="e.g. Lagos"
                  className={inputBaseClass}
                />
                {profileFieldErrors.state && (
                  <p className="mt-1 text-xs text-red-400">{profileFieldErrors.state}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-country"
                  className="block text-xs font-semibold uppercase tracking-wider mb-2 text-white/70"
                >
                  Country
                </label>
                <input
                  id="profile-country"
                  type="text"
                  value={personalInfo.country}
                  onChange={(e) =>
                    onChangePersonalInfo({ ...personalInfo, country: e.target.value })
                  }
                  placeholder="e.g. Nigeria"
                  className={inputBaseClass}
                />
                {profileFieldErrors.country && (
                  <p className="mt-1 text-xs text-red-400">{profileFieldErrors.country}</p>
                )}
              </div>
            </div>
          </div>

          {/* Form Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              disabled={isSavingProfile}
              onClick={handleCancel}
              className="w-full sm:w-auto rounded-xl px-5 py-2.5 text-xs font-semibold text-white/70 hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSavingProfile}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFB400] px-6 py-3 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] active:scale-[0.98] shadow-md shadow-[#FFB400]/20 disabled:opacity-50 cursor-pointer ${focusRing}`}
            >
              {isSavingProfile ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Updating Profile...</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </article>
  );
}

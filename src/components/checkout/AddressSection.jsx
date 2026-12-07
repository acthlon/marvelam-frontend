import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookUser,
  Briefcase,
  Check,
  Edit2,
  Home,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";

const ADDRESS_TYPES = [
  { value: "HOME", label: "Home", icon: Home },
  { value: "WORK", label: "Work", icon: Briefcase },
  { value: "OTHERS", label: "Other", icon: MapPin },
];

const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Kano",
  "Enugu",
  "Ogun",
  "Delta",
  "Edo",
  "Kaduna",
  "Anambra",
  "Akwa Ibom",
  "Imo",
  "Ondo",
  "Osun",
  "Kwara",
];

function normalizeAddressType(raw) {
  const upper = String(raw || "HOME").toUpperCase();
  if (upper === "OFFICE") return "WORK";
  if (upper === "OTHER") return "OTHERS";
  if (ADDRESS_TYPES.some((t) => t.value === upper)) return upper;
  return "HOME";
}

function createEmptyAddress(defaultEmail = "", makeDefault = false) {
  return {
    id: null,
    first_name: "",
    last_name: "",
    phone_number: "",
    alternative_phone_number: "",
    email: defaultEmail,
    delivery_address: "",
    city: "",
    state: "Lagos",
    country: "Nigeria",
    additional_info: "",
    address_type: "HOME",
    is_default: makeDefault,
  };
}

function validateAddressForm(values) {
  const errors = {};
  if (!values.first_name?.trim()) errors.first_name = "First name is required";
  if (!values.last_name?.trim()) errors.last_name = "Last name is required";
  if (!values.phone_number?.trim())
    errors.phone_number = "Phone number is required";
  if (!values.email?.trim() || !values.email.includes("@")) {
    errors.email = "Valid email is required";
  }
  if (!values.delivery_address?.trim()) {
    errors.delivery_address = "Delivery address is required";
  }
  if (!values.city?.trim()) errors.city = "City is required";
  if (!values.state?.trim()) errors.state = "State is required";
  return errors;
}

function extractApiAddressErrors(err) {
  const data = err?.response?.data;
  const fieldErrors = {};
  let generalError = "Unable to save address. Please check your details.";

  if (!data) return { fieldErrors, generalError };

  if (typeof data === "string") {
    return { fieldErrors, generalError: data };
  }

  if (data.detail) generalError = String(data.detail);
  else if (data.message) generalError = String(data.message);
  else if (data.error) generalError = String(data.error);
  else if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
    generalError = String(data.non_field_errors[0]);
  }

  const knownFields = [
    "first_name",
    "last_name",
    "phone_number",
    "alternative_phone_number",
    "email",
    "delivery_address",
    "city",
    "state",
    "country",
    "address_type",
    "additional_info",
  ];

  let foundFieldError = false;
  for (const key of knownFields) {
    if (data[key]) {
      foundFieldError = true;
      fieldErrors[key] = Array.isArray(data[key])
        ? String(data[key][0])
        : String(data[key]);
    }
  }

  if (foundFieldError && !data.detail && !data.message && !data.error) {
    generalError = "Please fix the highlighted address fields.";
  }

  return { fieldErrors, generalError };
}


function Field({ label, required = false, error, children }) {
  return (
    <div>
      <label className="font-sans text-xs font-semibold uppercase tracking-wider text-white/60">
        {label} {required && <span className="text-[#FFB400]">*</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {error && (
        <p className="mt-1 font-sans text-[11px] text-red-400">{error}</p>
      )}
    </div>
  );
}

function ModalShell({ isOpen, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-[#151515] text-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F9FAFB]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 font-sans text-xs text-white/55">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

function AddressCard({
  address,
  isSelected = false,
  interactive = false,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
  isDeletingConfirm = false,
  isDeleting = false,
  isSettingDefault = false,
  onRequestDelete,
  onCancelDelete,
}) {
  const normalizedType = normalizeAddressType(address.address_type);
  const typeMeta =
    ADDRESS_TYPES.find((t) => t.value === normalizedType) || ADDRESS_TYPES[0];
  const TypeIcon = typeMeta.icon;

  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onSelect?.(address.id) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect?.(address.id);
              }
            }
          : undefined
      }
      aria-pressed={interactive ? isSelected : undefined}
      className={`rounded-xl border p-4 transition-all duration-150 ${
        interactive ? "cursor-pointer" : ""
      } ${
        isSelected
          ? "border-[#FFB400]/75 bg-white/[0.04]"
          : "border-white/12 bg-[#1A1A1A]/75 hover:border-white/25"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {interactive && (
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                isSelected
                  ? "border-[#FFB400] bg-[#FFB400] text-[#0F0F0F]"
                  : "border-white/30 bg-transparent"
              }`}
            >
              {isSelected && <Check size={12} className="stroke-[3]" />}
            </span>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-sans text-sm font-semibold text-white">
                {address.first_name} {address.last_name}
              </p>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-sans text-[10px] font-medium uppercase tracking-wider text-white/75">
                <TypeIcon size={10} className="text-white/60" />
                {typeMeta.label}
              </span>

              {address.is_default && (
                <span className="inline-flex items-center rounded-full border border-[#FFB400]/40 bg-[#FFB400]/15 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-[#FFB400]">
                  Default
                </span>
              )}
            </div>

            <p className="mt-1.5 font-sans text-xs leading-relaxed text-white/80">
              {address.delivery_address}
            </p>
            <p className="font-sans text-xs text-white/55">
              {address.city}, {address.state}
              {address.country ? `, ${address.country}` : ""}
            </p>
            <p className="mt-1.5 font-sans text-xs text-white/60">
              {address.phone_number}
              {address.alternative_phone_number
                ? ` · ${address.alternative_phone_number}`
                : ""}
              {address.email ? ` · ${address.email}` : ""}
            </p>
            {address.additional_info && (
              <p className="mt-1 font-sans text-[11px] italic text-white/45 line-clamp-1">
                Note: {address.additional_info}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls (Edit / Delete) */}
        {(onEdit || onDelete) && (
          <div
            className="flex shrink-0 items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {onEdit && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => onEdit(address)}
                aria-label={`Edit address for ${address.first_name}`}
                className="rounded-md p-1.5 text-white/55 transition-colors hover:bg-white/10 hover:text-[#FFB400] disabled:opacity-40 cursor-pointer"
              >
                <Edit2 size={14} />
              </button>
            )}

            {onDelete &&
              (!isDeletingConfirm ? (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => onRequestDelete?.(address.id)}
                  aria-label={`Delete address for ${address.first_name}`}
                  className="rounded-md p-1.5 text-white/55 transition-colors hover:bg-red-500/15 hover:text-red-400 disabled:opacity-40 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              ) : (
                <div className="flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDelete(address.id)}
                    className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-red-400 hover:text-red-300 disabled:opacity-50 cursor-pointer"
                  >
                    {isDeleting ? (
                      <Loader2 size={11} className="animate-spin" />
                    ) : null}
                    Remove
                  </button>
                  <span className="text-white/25">|</span>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={onCancelDelete}
                    className="font-sans text-[11px] text-white/65 hover:text-white disabled:opacity-50 cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Inline Default Toggle on Non-Default Card */}
      {!address.is_default && onSetDefault && (
        <div
          className="mt-3 border-t border-white/10 pt-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <label className="inline-flex cursor-pointer items-center gap-2 font-sans text-xs text-white/70 transition-colors hover:text-[#FFB400]">
            {isSettingDefault ? (
              <Loader2 size={13} className="animate-spin text-[#FFB400]" />
            ) : (
              <input
                type="checkbox"
                checked={false}
                disabled={isSettingDefault}
                onChange={(e) => {
                  if (e.target.checked) onSetDefault(address.id);
                }}
                className="h-3.5 w-3.5 rounded border-white/30 bg-transparent accent-[#FFB400] cursor-pointer"
              />
            )}
            <span>
              {isSettingDefault
                ? "Updating default address..."
                : "Set this address as default"}
            </span>
          </label>
        </div>
      )}
    </div>
  );
}


export default function AddressSection({
  addresses = [],
  selectedAddressId,
  onSelectAddress,
  onSaveAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  defaultEmail = "",
  isLoading = false,
  sectionError = "",
}) {
  const [modalMode, setModalMode] = useState(null); // null | "form" | "list"
  const [returnToListAfterForm, setReturnToListAfterForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formValues, setFormValues] = useState(() =>
    createEmptyAddress(defaultEmail, false)
  );
  const [formErrors, setFormErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [settingDefaultId, setSettingDefaultId] = useState(null);
  const [actionError, setActionError] = useState("");

  const selectedAddress =
    addresses.find((a) => String(a.id) === String(selectedAddressId)) || null;

  const inputClasses =
    "w-full rounded-lg border border-white/15 bg-[#1A1A1A] px-3.5 py-2.5 font-sans text-sm text-white placeholder:text-white/35 transition-colors focus:border-[#FFB400] focus:outline-none";

  const closeModal = () => {
    if (isSaving) return;
    setModalMode(null);
    setReturnToListAfterForm(false);
    setEditingId(null);
    setFormErrors({});
    setApiError("");
    setConfirmDeleteId(null);
  };

  const openCreateForm = ({ fromList = false } = {}) => {
    setEditingId(null);
    setFormValues(createEmptyAddress(defaultEmail, addresses.length === 0));
    setFormErrors({});
    setApiError("");
    setConfirmDeleteId(null);
    setReturnToListAfterForm(fromList);
    setModalMode("form");
  };

  const openEditForm = (address, { fromList = false } = {}) => {
    setEditingId(address.id);
    setFormValues({
      ...createEmptyAddress(defaultEmail),
      ...address,
      alternative_phone_number: address.alternative_phone_number || "",
      additional_info: address.additional_info || "",
      address_type: normalizeAddressType(address.address_type),
    });
    setFormErrors({});
    setApiError("");
    setConfirmDeleteId(null);
    setReturnToListAfterForm(fromList);
    setModalMode("form");
  };

  const openSavedList = () => {
    setConfirmDeleteId(null);
    setActionError("");
    setModalMode("list");
  };

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (apiError) setApiError("");
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const validation = validateAddressForm(formValues);
    if (Object.keys(validation).length > 0) {
      setFormErrors(validation);
      return;
    }

    setIsSaving(true);
    setApiError("");
    try {
      await onSaveAddress({
        ...formValues,
        id: editingId,
      });
      setModalMode(null);
      setReturnToListAfterForm(false);
      setEditingId(null);
      setFormErrors({});
    } catch (err) {
      const { fieldErrors, generalError } = extractApiAddressErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
      setApiError(generalError);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChooseFromList = (id) => {
    onSelectAddress(id);
    closeModal();
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setActionError("");
    try {
      await onDeleteAddress(id);
      setConfirmDeleteId(null);
    } catch (err) {
      const { generalError } = extractApiAddressErrors(err);
      setActionError(generalError);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (id) => {
    setSettingDefaultId(id);
    setActionError("");
    try {
      await onSetDefaultAddress(id);
    } catch (err) {
      const { generalError } = extractApiAddressErrors(err);
      setActionError(generalError);
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <section
      id="checkout-address-section"
      className="rounded-2xl border border-white/10 bg-[#151515] p-5 sm:p-6 shadow-sm"
    >
      {/* Section Header */}
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-sans text-xs font-semibold transition-colors ${
            selectedAddress
              ? "border-[#FFB400]/60 bg-[#FFB400]/10 text-[#FFB400]"
              : "border-white/15 bg-[#1E1E1E] text-white/80"
          }`}
        >
          1
        </span>
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F9FAFB]">
            Delivery Address
          </h2>
          <p className="font-sans text-xs text-white/50">
            Create a new destination or choose from your saved addresses
          </p>
        </div>
      </div>

      {/* Two Primary Action Buttons */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => openCreateForm({ fromList: false })}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-[#1A1A1A] px-4 py-3 font-sans text-xs font-semibold text-white transition-all hover:border-[#FFB400]/70 hover:text-[#FFB400] disabled:opacity-50 cursor-pointer"
        >
          <Plus size={15} className="stroke-[2.2]" />
          <span>Create New Address</span>
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={openSavedList}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1A1A1A] px-4 py-3 font-sans text-xs font-semibold text-white/85 transition-all hover:border-[#FFB400]/70 hover:text-[#FFB400] disabled:opacity-50 cursor-pointer"
        >
          <BookUser size={15} className="text-white/60" />
          <span>Choose From Existing Address</span>
          {addresses.length > 0 && (
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-sans text-[10px] font-bold text-white/85">
              {addresses.length}
            </span>
          )}
        </button>
      </div>

      {(sectionError || actionError) && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-400">
          <AlertCircle size={14} className="shrink-0" />
          <span>{sectionError || actionError}</span>
        </div>
      )}

      {/* Active / Default Address Card */}
      {isLoading ? (
        <div className="mt-4 h-28 w-full animate-pulse rounded-xl border border-white/10 bg-[#1A1A1A]" />
      ) : (
        selectedAddress && (
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[11px] font-semibold uppercase tracking-wider text-white/45">
                {selectedAddress.is_default
                  ? "Default Delivery Address"
                  : "Selected Delivery Address"}
              </span>
            </div>

            <AddressCard
              address={selectedAddress}
              isSelected
              onEdit={(addr) => openEditForm(addr, { fromList: false })}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
              isDeletingConfirm={confirmDeleteId === selectedAddress.id}
              isDeleting={deletingId === selectedAddress.id}
              isSettingDefault={settingDefaultId === selectedAddress.id}
              onRequestDelete={setConfirmDeleteId}
              onCancelDelete={() => setConfirmDeleteId(null)}
            />
          </div>
        )
      )}

     
      <ModalShell
        isOpen={modalMode === "form"}
        onClose={closeModal}
        title={editingId ? "Edit Delivery Address" : "Create New Address"}
        subtitle={
          editingId
            ? "Update recipient and street details below"
            : "Save a new delivery destination to your address book"
        }
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {apiError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-400">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First Name" required error={formErrors.first_name}>
              <input
                type="text"
                name="first_name"
                value={formValues.first_name}
                onChange={handleFieldChange("first_name")}
                placeholder="First name"
                autoComplete="given-name"
                className={`${inputClasses} ${
                  formErrors.first_name ? "border-red-500" : ""
                }`}
              />
            </Field>

            <Field label="Last Name" required error={formErrors.last_name}>
              <input
                type="text"
                name="last_name"
                value={formValues.last_name}
                onChange={handleFieldChange("last_name")}
                placeholder="Last name"
                autoComplete="family-name"
                className={`${inputClasses} ${
                  formErrors.last_name ? "border-red-500" : ""
                }`}
              />
            </Field>

            <Field
              label="Phone Number"
              required
              error={formErrors.phone_number}
            >
              <input
                type="tel"
                name="phone_number"
                value={formValues.phone_number}
                onChange={handleFieldChange("phone_number")}
                placeholder="+234 800 000 0000"
                autoComplete="tel"
                className={`${inputClasses} ${
                  formErrors.phone_number ? "border-red-500" : ""
                }`}
              />
            </Field>

            <Field
              label="Alternative Phone (Optional)"
              error={formErrors.alternative_phone_number}
            >
              <input
                type="tel"
                name="alternative_phone_number"
                value={formValues.alternative_phone_number}
                onChange={handleFieldChange("alternative_phone_number")}
                placeholder="+234 800 000 0000"
                className={`${inputClasses} ${
                  formErrors.alternative_phone_number ? "border-red-500" : ""
                }`}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label="Email Address" required error={formErrors.email}>
                <input
                  type="email"
                  name="email"
                  value={formValues.email}
                  onChange={handleFieldChange("email")}
                  placeholder="you@email.com"
                  autoComplete="email"
                  className={`${inputClasses} ${
                    formErrors.email ? "border-red-500" : ""
                  }`}
                />
              </Field>
            </div>

            <div className="sm:col-span-2">
              <Field
                label="Street / Delivery Address"
                required
                error={formErrors.delivery_address}
              >
                <input
                  type="text"
                  name="delivery_address"
                  value={formValues.delivery_address}
                  onChange={handleFieldChange("delivery_address")}
                  placeholder="House number, street name, and apartment/suite"
                  autoComplete="street-address"
                  className={`${inputClasses} ${
                    formErrors.delivery_address ? "border-red-500" : ""
                  }`}
                />
              </Field>
            </div>

            <Field label="City" required error={formErrors.city}>
              <input
                type="text"
                name="city"
                value={formValues.city}
                onChange={handleFieldChange("city")}
                placeholder="e.g. Ikeja, Lekki, Victoria Island"
                className={`${inputClasses} ${
                  formErrors.city ? "border-red-500" : ""
                }`}
              />
            </Field>

            <Field label="State" required error={formErrors.state}>
              <select
                name="state"
                value={formValues.state}
                onChange={handleFieldChange("state")}
                className={`${inputClasses} ${
                  formErrors.state ? "border-red-500" : ""
                }`}
              >
                <option value="">Select state</option>
                {NIGERIAN_STATES.map((state) => (
                  <option
                    key={state}
                    value={state}
                    className="bg-[#1A1A1A] text-white"
                  >
                    {state}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Country" error={formErrors.country}>
              <input
                type="text"
                name="country"
                value={formValues.country}
                onChange={handleFieldChange("country")}
                placeholder="Country"
                autoComplete="country-name"
                className={inputClasses}
              />
            </Field>

            <Field label="Address Label" error={formErrors.address_type}>
              <div className="grid grid-cols-3 gap-2">
                {ADDRESS_TYPES.map((type) => {
                  const Icon = type.icon;
                  const active = formValues.address_type === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() =>
                        setFormValues((prev) => ({
                          ...prev,
                          address_type: type.value,
                        }))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 font-sans text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400]"
                          : "border-white/15 bg-[#1A1A1A] text-white/65 hover:border-white/30 hover:text-white"
                      }`}
                    >
                      <Icon size={13} />
                      {type.label}
                    </button>
                  );
                })}
              </div>
            </Field>

            <div className="sm:col-span-2">
              <Field
                label="Additional Delivery Notes (Optional)"
                error={formErrors.additional_info}
              >
                <textarea
                  name="additional_info"
                  value={formValues.additional_info}
                  onChange={handleFieldChange("additional_info")}
                  rows={2}
                  placeholder="Landmarks, delivery instructions, gate access codes..."
                  className={`${inputClasses} resize-none`}
                />
              </Field>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/10 bg-[#1A1A1A]/70 px-3.5 py-2.5 font-sans text-xs text-white/80 transition-colors hover:border-white/25 hover:text-white">
            <input
              type="checkbox"
              checked={Boolean(formValues.is_default)}
              onChange={(e) =>
                setFormValues((prev) => ({
                  ...prev,
                  is_default: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-white/30 bg-transparent accent-[#FFB400] cursor-pointer"
            />
            <span>Set this address as my default delivery address</span>
          </label>

          <div className="flex flex-col-reverse gap-2.5 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={isSaving}
              onClick={() =>
                returnToListAfterForm ? setModalMode("list") : closeModal()
              }
              className="rounded-lg border border-white/15 px-5 py-2.5 font-sans text-xs font-semibold text-white/75 transition-colors hover:border-white/35 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              {returnToListAfterForm ? "Back to Saved" : "Cancel"}
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFB400] px-6 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  {editingId ? "Updating..." : "Saving..."}
                </>
              ) : (
                <>
                  <Check size={14} className="stroke-[2.5]" />
                  {editingId ? "Update & Use Address" : "Save & Use Address"}
                </>
              )}
            </button>
          </div>
        </form>
      </ModalShell>

     
      <ModalShell
        isOpen={modalMode === "list"}
        onClose={closeModal}
        title="Saved Delivery Addresses"
        subtitle="Select an address for this order, update details, or set a default"
      >
        {actionError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-400">
            <AlertCircle size={14} className="shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#1A1A1A]/50 p-8 text-center">
            <MapPin size={28} className="mx-auto text-[#FFB400]/80" />
            <p className="mt-3 font-sans text-sm font-semibold text-white">
              No Saved Addresses Yet
            </p>
            <p className="mt-1 font-sans text-xs text-white/55">
              Create your first delivery address to save it for faster checkout.
            </p>
            <button
              type="button"
              onClick={() => openCreateForm({ fromList: true })}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FFB400] px-5 py-2.5 font-sans text-xs font-bold text-[#0F0F0F] transition-colors hover:bg-[#FFB400]/90 cursor-pointer"
            >
              <Plus size={14} className="stroke-[2.5]" />
              Create New Address
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                interactive
                isSelected={String(address.id) === String(selectedAddressId)}
                onSelect={handleChooseFromList}
                onEdit={(addr) => openEditForm(addr, { fromList: true })}
                onDelete={handleDelete}
                onSetDefault={handleSetDefault}
                isDeletingConfirm={confirmDeleteId === address.id}
                isDeleting={deletingId === address.id}
                isSettingDefault={settingDefaultId === address.id}
                onRequestDelete={setConfirmDeleteId}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            ))}

            <div className="border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => openCreateForm({ fromList: true })}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#FFB400]/50 bg-[#FFB400]/[0.06] py-3 font-sans text-xs font-semibold text-[#FFB400] transition-colors hover:bg-[#FFB400]/15 cursor-pointer"
              >
                <Plus size={14} /> Add Another Address
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </section>
  );
}

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Edit2,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import apiClient, { ENDPOINTS } from "../../utils/client";
import { focusRing } from "../../utils/theme";
import {
  ADDRESS_TYPES,
  extractDrfErrors,
  NIGERIAN_STATES,
  normalizeAddressType,
} from "./accountUtils";


function createEmptyAddressForm(profile) {
  return {
    id: null,
    first_name: profile?.firstName || "",
    last_name: profile?.lastName || "",
    phone_number: profile?.phone || "",
    alternative_phone_number: "",
    email: profile?.email || "",
    delivery_address: "",
    city: profile?.city || "",
    state: profile?.state || "Lagos",
    country: profile?.country || "Nigeria",
    address_type: "HOME",
    additional_info: "",
    is_default: false,
  };
}

function buildAddressPayload(values) {
  return {
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    phone_number: values.phone_number.trim(),
    alternative_phone_number: values.alternative_phone_number?.trim() || null,
    email: values.email.trim(),
    delivery_address: values.delivery_address.trim(),
    city: values.city.trim(),
    state: values.state.trim(),
    country: values.country?.trim() || "Nigeria",
    address_type: normalizeAddressType(values.address_type),
    additional_info: values.additional_info?.trim() || "",
    is_default: Boolean(values.is_default),
  };
}

export default function AddressesSection({
  addresses,
  personalInfo,
  isHydrating,
  onAddressesChange,
  onRefreshAddresses,
  showToast,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(() => createEmptyAddressForm(personalInfo));
  const [modalError, setModalError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [actionError, setActionError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [settingDefaultId, setSettingDefaultId] = useState(null);

  const openAddModal = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...createEmptyAddressForm(personalInfo),
      is_default: addresses.length === 0,
    });
    setModalError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (addr) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      id: addr.id,
      first_name: addr.first_name || "",
      last_name: addr.last_name || "",
      phone_number: addr.phone_number || "",
      alternative_phone_number: addr.alternative_phone_number || "",
      email: addr.email || personalInfo.email || "",
      delivery_address: addr.delivery_address || "",
      city: addr.city || "",
      state: addr.state || "Lagos",
      country: addr.country || "Nigeria",
      address_type: normalizeAddressType(addr.address_type),
      additional_info: addr.additional_info || "",
      is_default: Boolean(addr.is_default),
    });
    setModalError("");
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSetDefault = async (id) => {
    setSettingDefaultId(id);
    setActionError("");
    try {
      await apiClient.patch(ENDPOINTS.DELIVERY_ADDRESS_MANAGE(id), { is_default: true });
      onAddressesChange((prev) =>
        prev.map((a) => ({ ...a, is_default: String(a.id) === String(id) }))
      );
      showToast("Default delivery address updated.");
    } catch (err) {
      const { generalError } = extractDrfErrors(err, "Unable to set default delivery address.");
      setActionError(generalError);
      showToast(generalError, "error");
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setActionError("");
    try {
      await apiClient.delete(ENDPOINTS.DELIVERY_ADDRESS_MANAGE(id));
      onAddressesChange((prev) => prev.filter((a) => String(a.id) !== String(id)));
      setConfirmDeleteId(null);
      showToast("Address removed from your address book.");
    } catch (err) {
      const { generalError } = extractDrfErrors(err, "Unable to delete this address.");
      setActionError(generalError);
      showToast(generalError, "error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    setModalError("");
    setFieldErrors({});

    const validation = {};
    if (!addressForm.first_name.trim()) validation.first_name = "First name is required";
    if (!addressForm.last_name.trim()) validation.last_name = "Last name is required";
    if (!addressForm.phone_number.trim()) validation.phone_number = "Phone number is required";
    if (!addressForm.email.trim() || !addressForm.email.includes("@")) {
      validation.email = "Valid email is required";
    }
    if (!addressForm.delivery_address.trim()) {
      validation.delivery_address = "Street / delivery address is required";
    }
    if (!addressForm.city.trim()) validation.city = "City is required";
    if (!addressForm.state.trim()) validation.state = "State is required";

    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      setModalError("Please complete all required address fields.");
      return;
    }

    const payload = buildAddressPayload(addressForm);
    setIsSavingAddress(true);

    try {
      if (editingAddressId) {
        const res = await apiClient.patch(
          ENDPOINTS.DELIVERY_ADDRESS_MANAGE(editingAddressId),
          payload
        );
        const updated = res?.data?.data || res?.data || { ...payload, id: editingAddressId };
        const nextId = updated.id || editingAddressId;

        onAddressesChange((prev) =>
          prev.map((addr) =>
            String(addr.id) === String(nextId)
              ? { ...addr, ...updated, id: nextId }
              : updated.is_default || payload.is_default
              ? { ...addr, is_default: false }
              : addr
          )
        );
        showToast("Address updated successfully.");
      } else {
        const res = await apiClient.post(ENDPOINTS.DELIVERY_ADDRESS, payload);
        const created = res?.data?.data || res?.data;

        if (created?.id) {
          onAddressesChange((prev) => [
            ...(created.is_default || payload.is_default
              ? prev.map((a) => ({ ...a, is_default: false }))
              : prev),
            created,
          ]);
        } else {
          await onRefreshAddresses();
        }
        showToast("New address added to your address book.");
      }

      setModalOpen(false);
      setEditingAddressId(null);
    } catch (err) {
      const { generalError, fieldErrors: apiFieldErrors } = extractDrfErrors(
        err,
        "Unable to save address. Please check your entries."
      );
      setFieldErrors(apiFieldErrors);
      setModalError(generalError);
    } finally {
      setIsSavingAddress(false);
    }
  };

  return (
    <>
      <article className="rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-md">
        <div className="border-b border-white/10 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">Saved Addresses</h3>
            <p className="mt-1 text-xs sm:text-sm text-white/60">
              Manage delivery destinations synced with your checkout address book.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className={`inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 text-xs font-bold text-[#0F0F0F] transition-all hover:bg-[#FFB400]/90 hover:scale-[1.02] shadow-sm cursor-pointer ${focusRing}`}
          >
            <Plus size={15} />
            <span>Add New Address</span>
          </button>
        </div>

        {actionError && (
          <div
            role="alert"
            className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-400"
          >
            <AlertCircle size={15} className="shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {isHydrating ? (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-44 animate-pulse rounded-xl bg-white/5" />
            <div className="h-44 animate-pulse rounded-xl bg-white/5" />
          </div>
        ) : addresses.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-white/15 bg-[#1C1C1C]/60 p-10 text-center">
            <MapPin size={28} className="mx-auto text-[#FFB400]/70" />
            <p className="mt-3 text-sm font-semibold text-white">
              No saved delivery addresses yet
            </p>
            <p className="mt-1 text-xs text-white/50">
              Add a home, work, or studio destination for faster checkout.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-4 py-2.5 text-xs font-bold text-[#0F0F0F] hover:bg-[#FFB400]/90 cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Delivery Address</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => {
              const normType = normalizeAddressType(addr.address_type);
              const isDeleting = deletingId === addr.id;
              const isSettingDefault = settingDefaultId === addr.id;

              return (
                <div
                  key={addr.id}
                  className={`relative flex flex-col justify-between rounded-xl border p-5 transition-all ${
                    addr.is_default
                      ? "border-[#FFB400]/50 bg-[#1A1812]"
                      : "border-white/10 bg-[#1C1C1C] hover:border-white/20"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          normType === "HOME"
                            ? "bg-blue-500/10 text-blue-400"
                            : normType === "WORK"
                            ? "bg-purple-500/10 text-purple-400"
                            : "bg-white/10 text-white/75"
                        }`}
                      >
                        {normType}
                      </span>

                      {addr.is_default && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB400]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#FFB400]">
                          <Check size={11} className="stroke-[3]" />
                          Default
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1 text-xs">
                      <p className="font-bold text-sm text-white">
                        {addr.first_name} {addr.last_name}
                      </p>
                      <p className="leading-relaxed text-white/80">{addr.delivery_address}</p>
                      <p className="text-white/60">
                        {addr.city}, {addr.state}
                        {addr.country ? `, ${addr.country}` : ""}
                      </p>
                      <p className="font-mono text-xs pt-1 text-[#FFB400]">
                        {addr.phone_number}
                        {addr.alternative_phone_number ? ` · ${addr.alternative_phone_number}` : ""}
                      </p>
                      {addr.email && (
                        <p className="text-[11px] text-white/50 truncate">{addr.email}</p>
                      )}
                      {addr.additional_info && (
                        <div className="mt-2 rounded-lg bg-[#252525] p-2.5 text-[11px] italic text-white/60">
                          &ldquo;{addr.additional_info}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                    {!addr.is_default ? (
                      <button
                        type="button"
                        disabled={isSettingDefault}
                        onClick={() => handleSetDefault(addr.id)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#FFB400] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {isSettingDefault && <Loader2 size={12} className="animate-spin" />}
                        <span>{isSettingDefault ? "Updating..." : "Set as default"}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={12} />
                        Active Delivery Destination
                      </span>
                    )}

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => openEditModal(addr)}
                        className="flex items-center gap-1 text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
                        title="Edit Address"
                      >
                        <Edit2 size={13} />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteId !== addr.id ? (
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(addr.id)}
                          className="flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors cursor-pointer disabled:opacity-40"
                          title="Delete Address"
                        >
                          <Trash2 size={13} />
                          <span>Remove</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-0.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(addr.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 hover:text-red-300 cursor-pointer disabled:opacity-50"
                          >
                            {isDeleting && <Loader2 size={11} className="animate-spin" />}
                            <span>Confirm</span>
                          </button>
                          <span className="text-white/25">|</span>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-white/60 hover:text-white cursor-pointer"
                          >
                            Keep
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>

      {/* Address Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in"
          onClick={() => !isSavingAddress && setModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151515] p-6 sm:p-8 shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-display text-xl font-bold">
                {editingAddressId ? "Edit Delivery Address" : "Add New Delivery Address"}
              </h3>
              <button
                type="button"
                disabled={isSavingAddress}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full p-1 text-neutral-400 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-5 space-y-4">
              {modalError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
                >
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    First Name <span className="text-[#FFB400]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.first_name}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, first_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                  {fieldErrors.first_name && (
                    <p className="mt-1 text-[11px] text-red-400">{fieldErrors.first_name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Last Name <span className="text-[#FFB400]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.last_name}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, last_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                  {fieldErrors.last_name && (
                    <p className="mt-1 text-[11px] text-red-400">{fieldErrors.last_name}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Phone Number <span className="text-[#FFB400]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={addressForm.phone_number}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, phone_number: e.target.value })
                    }
                    placeholder="+234 800 000 0000"
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                  {fieldErrors.phone_number && (
                    <p className="mt-1 text-[11px] text-red-400">{fieldErrors.phone_number}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Alternative Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={addressForm.alternative_phone_number}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        alternative_phone_number: e.target.value,
                      })
                    }
                    placeholder="+234 800 000 0000"
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                  {fieldErrors.alternative_phone_number && (
                    <p className="mt-1 text-[11px] text-red-400">
                      {fieldErrors.alternative_phone_number}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Recipient Email <span className="text-[#FFB400]">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={addressForm.email}
                  onChange={(e) => setAddressForm({ ...addressForm, email: e.target.value })}
                  placeholder="you@email.com"
                  className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-[11px] text-red-400">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Street / Delivery Address <span className="text-[#FFB400]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.delivery_address}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, delivery_address: e.target.value })
                  }
                  placeholder="House number, street name, apartment or suite"
                  className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                />
                {fieldErrors.delivery_address && (
                  <p className="mt-1 text-[11px] text-red-400">
                    {fieldErrors.delivery_address}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    City <span className="text-[#FFB400]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    placeholder="e.g. Lekki"
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                  {fieldErrors.city && (
                    <p className="mt-1 text-[11px] text-red-400">{fieldErrors.city}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    State <span className="text-[#FFB400]">*</span>
                  </label>
                  <select
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  >
                    <option value="">Select state</option>
                    {!NIGERIAN_STATES.includes(addressForm.state) && addressForm.state && (
                      <option value={addressForm.state}>{addressForm.state}</option>
                    )}
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.state && (
                    <p className="mt-1 text-[11px] text-red-400">{fieldErrors.state}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Country</label>
                  <input
                    type="text"
                    value={addressForm.country}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, country: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] px-3.5 py-2.5 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Address Label</label>
                <div className="grid grid-cols-3 gap-2">
                  {ADDRESS_TYPES.map((type) => {
                    const Icon = type.icon;
                    const active = addressForm.address_type === type.value;
                    return (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() =>
                          setAddressForm({ ...addressForm, address_type: type.value })
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? "border-[#FFB400] bg-[#FFB400]/15 text-[#FFB400]"
                            : "border-white/15 bg-[#1C1C1C] text-white/70 hover:border-white/30"
                        }`}
                      >
                        <Icon size={13} />
                        <span>{type.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={addressForm.additional_info}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, additional_info: e.target.value })
                  }
                  placeholder="Gate code, landmark, calling instructions"
                  className="w-full rounded-xl border border-white/15 bg-[#1C1C1C] p-3 text-xs font-medium text-white focus:border-[#FFB400] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="modal-default"
                  checked={addressForm.is_default}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, is_default: e.target.checked })
                  }
                  className="rounded accent-[#FFB400] cursor-pointer"
                />
                <label htmlFor="modal-default" className="text-xs font-medium cursor-pointer">
                  Set as default shipping address
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  disabled={isSavingAddress}
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-neutral-400 hover:text-white cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFB400] px-5 py-2.5 text-xs font-bold text-[#0F0F0F] hover:bg-[#FFB400]/90 shadow-md shadow-[#FFB400]/20 cursor-pointer disabled:opacity-50"
                >
                  {isSavingAddress && <Loader2 size={14} className="animate-spin" />}
                  <span>
                    {isSavingAddress
                      ? "Saving..."
                      : editingAddressId
                      ? "Update Address"
                      : "Save Address"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

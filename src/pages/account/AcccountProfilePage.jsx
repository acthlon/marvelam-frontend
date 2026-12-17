
// ARCHITECTURE: Reads shared hydrated profile, addresses, and order stats from
//               AccountLayout via useOutletContext() with zero redundant fetches.

import { useState } from "react";
import { useOutletContext } from "react-router";

import AccountHeroHeader from "../../components/account/AccountHeroHeader";
import AddressesSection from "../../components/account/AddressesSection";
import MeasurementsSection from "../../components/account/MeasurementsSection";
import PreferencesSection from "../../components/account/PreferencesSection";
import ProfileDetailsSection from "../../components/account/ProfileDetailsSection";
import SecuritySection from "../../components/account/SecuritySection";
import WalletSection from "../../components/account/WalletSection";
import {
  DEFAULT_MEASUREMENT_PROFILES,
  readScopedJson,
} from "../../components/account/accountUtils";


export default function AccountProfilePage() {
  const {
    userId,
    activeTab,
    setActiveTab,
    personalInfo,
    setPersonalInfo,
    savedPersonalInfo,
    avatarFile,
    profileError,
    setProfileError,
    isHydrating,
    addresses,
    setAddresses,
    orderStats,
    walletBalance,
    handleAvatarChange,
    handleClearAvatarPreview,
    handleProfileSaved,
    handleRefreshAddresses,
    handleLogout,
    handleSyncWalletBalance,
    showToast,
  } = useOutletContext();

  const measurementsStorageKey = userId ? `mac_measurements_${userId}` : null;
  const [measurementState, setMeasurementState] = useState(() =>
    readScopedJson(measurementsStorageKey, {
      unit: "inches",
      activeProfile: "Agbada Traditional",
      profiles: DEFAULT_MEASUREMENT_PROFILES,
    })
  );

  return (
    <section className="flex-1 min-w-0">
      <AccountHeroHeader
        firstName={personalInfo.firstName}
        city={personalInfo.city}
        state={personalInfo.state}
        country={personalInfo.country}
        isHydrating={isHydrating}
        orderStats={orderStats}
        addresses={addresses}
        fitProfilesCount={Object.keys(measurementState.profiles).length}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {activeTab === "wallet" && (
        <WalletSection
          initialBalance={walletBalance}
          onSyncWalletBalance={handleSyncWalletBalance}
        />
      )}

      {activeTab === "profile" && (
        <ProfileDetailsSection
          userId={userId}
          personalInfo={personalInfo}
          savedPersonalInfo={savedPersonalInfo}
          avatarFile={avatarFile}
          profileError={profileError}
          isHydrating={isHydrating}
          onChangePersonalInfo={setPersonalInfo}
          onAvatarChange={handleAvatarChange}
          onClearAvatarPreview={handleClearAvatarPreview}
          onProfileSaved={handleProfileSaved}
          onProfileError={setProfileError}
          showToast={showToast}
        />
      )}

      {activeTab === "measurements" && (
        <MeasurementsSection
          measurementState={measurementState}
          storageKey={measurementsStorageKey}
          onMeasurementStateChange={setMeasurementState}
          showToast={showToast}
        />
      )}

      {activeTab === "addresses" && (
        <AddressesSection
          addresses={addresses}
          personalInfo={personalInfo}
          isHydrating={isHydrating}
          onAddressesChange={setAddresses}
          onRefreshAddresses={handleRefreshAddresses}
          showToast={showToast}
        />
      )}

      {activeTab === "security" && (
        <SecuritySection
          userId={userId}
          userEmail={personalInfo.email}
          onLogout={handleLogout}
          showToast={showToast}
        />
      )}

      {activeTab === "preferences" && (
        <PreferencesSection userId={userId} showToast={showToast} />
      )}
    </section>
  );
}

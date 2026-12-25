import React from 'react';
import { getAllStates, getDistricts } from 'india-state-district';
import { FormField, inputClassName } from './FormControls';

export const INDIAN_STATES = getAllStates().sort((a, b) => a.name.localeCompare(b.name));

export function getIndianStateName(stateCode) {
  return INDIAN_STATES.find((state) => state.code === stateCode)?.name || '';
}

export function IndiaLocationFields({
  country,
  onCountryChange,
  stateCode,
  onStateChange,
  district,
  onDistrictChange,
}) {
  const districts = stateCode ? getDistricts(stateCode).slice().sort((a, b) => a.localeCompare(b)) : [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <FormField label="Country">
        <select
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
          className={inputClassName}
        >
          <option value="India">India</option>
        </select>
      </FormField>
      <FormField label="State">
        <select
          value={stateCode}
          onChange={(event) => onStateChange(event.target.value)}
          className={inputClassName}
        >
          <option value="">Select a state or union territory</option>
          {INDIAN_STATES.map((state) => (
            <option key={state.code} value={state.code}>{state.name}</option>
          ))}
        </select>
      </FormField>
      <FormField label="District">
        <select
          value={district}
          onChange={(event) => onDistrictChange(event.target.value)}
          className={inputClassName}
          disabled={!stateCode}
        >
          <option value="">Select a district</option>
          {districts.map((districtName) => (
            <option key={districtName} value={districtName}>{districtName}</option>
          ))}
        </select>
      </FormField>
    </div>
  );
}

"use client";

import { Pick } from "@/components/kit/pick";

/** 장치가 둘 이상일 때만 고르기 */
export function DevicePick({ devices, value, onChange, what }: { devices: MediaDeviceInfo[]; value: string; onChange: (id: string) => void; what: string }) {
  if (devices.length < 2) return null;
  return (
    <Pick
      aria-label={`${what} 고르기`}
      className="max-w-full min-w-40"
      options={devices.map((d, i) => ({ value: d.deviceId, label: d.label || `${what} ${i + 1}` }))}
      value={value}
      onChange={onChange}
    />
  );
}

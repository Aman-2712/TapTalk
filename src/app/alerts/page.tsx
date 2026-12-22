"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { Navbar } from "@/components/home/Navbar";
import {
  AlertDispatchOverlay,
  type ActiveAlertPayload,
} from "@/components/AlertDispatchOverlay";
import {
  MAX_EMERGENCY_CONTACTS,
  formatPhoneDisplay,
  requestNotificationPermission,
  requestShakePermission,
} from "@/lib/alertEngine";
import {
  db,
  ensureDatabaseSeeded,
  resetEmergencyContactsToDefaults,
} from "@/lib/db";
import type { EmergencyContact } from "@/types/aac";

function AlertsContent() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [repeatSeconds, setRepeatSeconds] = useState<5 | 10>(5);
  const [notifPermission, setNotifPermission] = useState<string>("default");
  const [activeAlert, setActiveAlert] = useState<ActiveAlertPayload | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  // Add contact form (for slots 5 & 6)
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [phone, setPhone] = useState("");

  async function refreshContacts() {
    await ensureDatabaseSeeded();
    const list = await db.emergencyContacts.orderBy("order").toArray();
    setContacts(list);
  }

  useEffect(() => {
    refreshContacts();
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    }
    const storedRepeat = window.localStorage.getItem("taptalk-alert-repeat");
    if (storedRepeat === "10") setRepeatSeconds(10);
  }, []);

  function flash(msg: string) {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(""), 3000);
  }

  function handleChangeRepeat(sec: 5 | 10) {
    setRepeatSeconds(sec);
    window.localStorage.setItem("taptalk-alert-repeat", String(sec));
  }

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      flash("Enter a valid 10-digit phone number.");
      return;
    }
    if (contacts.length >= MAX_EMERGENCY_CONTACTS) {
      flash(`Maximum ${MAX_EMERGENCY_CONTACTS} emergency contacts reached.`);
      return;
    }
    await db.emergencyContacts.put({
      id: `ec-${Date.now()}`,
      name: name.trim() || `Emergency Contact ${contacts.length + 1}`,
      relation: relation.trim() || "Caregiver",
      phone: digits.slice(-10),
      distanceM: 120 + contacts.length * 25,
      order: contacts.length + 1,
    });
    setName("");
    setRelation("");
    setPhone("");
    await refreshContacts();
    flash("Emergency contact saved offline!");
  }

  async function handleDelete(id: string) {
    await db.emergencyContacts.delete(id);
    await refreshContacts();
    flash("Contact removed.");
  }

  async function handleResetDemo() {
    await resetEmergencyContactsToDefaults();
    await refreshContacts();
    flash("Reset to the 4 default demo emergency numbers.");
  }

  async function handleEnableNotifications() {
    const res = await requestNotificationPermission();
    setNotifPermission(res);
    flash(
      res === "granted"
        ? "Browser notifications enabled!"
        : "Browser notifications blocked or unsupported — in-app alarm still works."
    );
  }

  async function handleTestAlert() {
    await requestShakePermission();
    setActiveAlert({
      needLabel: "Medicine / Help Needed",
      spokenMessage: "Demo Alert: I need help right now. Please respond.",
      chimePattern: "urgent",
      source: "Blink Test",
      triggeredAt: Date.now(),
    });
  }

  const openSlots = Math.max(0, MAX_EMERGENCY_CONTACTS - contacts.length);

  return (
    <div className="min-h-screen bg-cloud text-pine">
      <Navbar />

      <AlertDispatchOverlay
        alert={activeAlert}
        contacts={contacts}
        repeatSeconds={repeatSeconds}
        onChangeRepeat={handleChangeRepeat}
        onDismiss={() => setActiveAlert(null)}
      />

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-pine-3">
              <BellRing className="h-4 w-4" />
              Automated Home-Radius Alerts &amp; Shake-to-Stop
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Emergency Contacts &amp; Alarm
            </h1>
            <p className="max-w-2xl text-sm text-pine/72">
              When a user blinks on a need on <strong>/board</strong>, TapTalk
              alerts all saved contacts below with a dedicated chime and repeats
              every <strong>{repeatSeconds}s</strong> until someone responds or
              shakes the phone to stop.
            </p>
          </div>

          <button
            type="button"
            onClick={handleTestAlert}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-mint px-6 text-sm font-extrabold text-pine transition hover:brightness-105 cursor-pointer"
          >
            <BellRing className="h-4 w-4" />
            <span>Test Blink Alert &amp; Alarm</span>
          </button>
        </div>

        {statusMsg && (
          <div className="rounded-2xl bg-pine px-4 py-3 text-sm font-bold text-mint">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: Saved 4 Demo Contacts + 2 Addable Slots */}
          <section className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-pine">
                Saved Contacts ({contacts.length}/{MAX_EMERGENCY_CONTACTS})
              </h2>
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cloud-border bg-cloud-card px-3 text-xs font-bold text-pine hover:border-pine cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset 4 Demo Numbers
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="relative flex flex-col justify-between gap-3 rounded-2xl border border-cloud-border bg-cloud-card p-5"
                >
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label={`Remove ${c.name}`}
                    className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cloud-border bg-cloud text-pine/60 hover:border-pine hover:text-pine cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <div className="pr-8">
                    <span className="inline-flex rounded-full bg-mint/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-pine">
                      {c.isDemo ? "Demo Contact" : c.relation}
                    </span>
                    <h3 className="mt-2 font-display text-base font-extrabold text-pine">
                      {c.name}
                    </h3>
                    <p className="text-xs text-pine/60">{c.relation}</p>
                  </div>

                  <p className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold text-pine">
                    <Phone className="h-3.5 w-3.5 text-pine-3" />
                    {formatPhoneDisplay(c.phone)}
                  </p>
                </div>
              ))}

              {/* Empty placeholder cards for remaining slots (up to 6) */}
              {Array.from({ length: openSlots }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-cloud-border bg-cloud p-5 text-center"
                >
                  <Plus className="h-5 w-5 text-pine/40" />
                  <p className="text-xs font-bold text-pine/55">
                    Open Slot #{contacts.length + idx + 1}
                  </p>
                  <p className="text-[11px] text-pine/45">
                    Add a backup number →
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT: Add Contact Form + Repeat Interval + Shake-to-Stop Settings */}
          <div className="space-y-6 lg:col-span-5">
            <form
              onSubmit={handleAddContact}
              className="rounded-3xl bg-pine bg-pine-grid p-6 text-cloud space-y-4"
            >
              <h2 className="font-display text-lg font-extrabold text-mint">
                Add Emergency Contact ({openSlots} slot
                {openSlots === 1 ? "" : "s"} left)
              </h2>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={openSlots === 0}
                placeholder="Contact name (e.g., Neighbor Ravi)"
                className="h-11 w-full rounded-xl bg-pine-1 px-3.5 text-sm font-semibold text-cloud placeholder:text-cloud/45 disabled:opacity-50"
              />
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                disabled={openSlots === 0}
                placeholder="Relation (e.g., Family, Nurse, Neighbor)"
                className="h-11 w-full rounded-xl bg-pine-1 px-3.5 text-sm font-semibold text-cloud placeholder:text-cloud/45 disabled:opacity-50"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={openSlots === 0}
                placeholder="10-digit mobile number"
                className="h-11 w-full rounded-xl bg-pine-1 px-3.5 font-mono text-sm font-semibold text-cloud placeholder:text-cloud/45 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={openSlots === 0}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-mint text-sm font-extrabold text-pine transition hover:brightness-105 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Save Contact Offline
              </button>
            </form>

            {/* Repeat Timer + Notifications + Shake Info */}
            <div className="rounded-3xl border border-cloud-border bg-cloud-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-pine">
                    Auto-Repeat Alarm Interval
                  </h3>
                  <p className="text-xs text-pine/65">
                    Re-alerts if no caregiver responds
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-cloud-border bg-cloud p-1 text-xs font-extrabold">
                  {([5, 10] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleChangeRepeat(sec)}
                      className={`rounded-lg px-3 py-1.5 cursor-pointer ${
                        repeatSeconds === sec
                          ? "bg-pine text-mint"
                          : "text-pine/70"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-cloud-border pt-4">
                <div className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 text-pine-3" />
                  <div>
                    <p className="text-sm font-extrabold text-pine">
                      Browser Notifications
                    </p>
                    <p className="text-xs capitalize text-pine/65">
                      Status: {notifPermission}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="rounded-xl bg-pine px-3.5 py-2 text-xs font-bold text-cloud hover:bg-pine-2 cursor-pointer"
                >
                  Enable
                </button>
              </div>

              <div className="flex items-start gap-2.5 border-t border-cloud-border pt-4 text-xs text-pine/75">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-pine-3" />
                <p>
                  <strong className="text-pine">Shake to Stop:</strong> When a
                  caregiver responds on mobile, shaking the phone immediately
                  stops the repeating alarm — just like Instagram Shake-to-Reveal.
                </p>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-pine/65">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pine-3" />
                <p>
                  All numbers stay private inside your browser&apos;s IndexedDB
                  during demo mode.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AlertsPage() {
  return (
    <AuthGate toolName="Emergency Contacts & Alerts">
      <AlertsContent />
    </AuthGate>
  );
}

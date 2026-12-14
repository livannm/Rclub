import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReservationRequest } from "@/lib/reservations/reservation-schema";

const sendEmail = vi.hoisted(() => vi.fn());

vi.mock("@/lib/email/resend-client", () => ({
  getFromEmail: () => "club@rclub.test",
  sendEmail
}));

import { sendConfirmationEmail, sendRequestReceivedEmail } from "@/lib/email/reservation-emails";

function reservation(overrides: Partial<ReservationRequest> = {}): ReservationRequest {
  return {
    id: "res-1",
    full_name: "Marie Curie",
    email: "marie@example.com",
    phone: "0604050607",
    guest_count: 4,
    date_requested: "2026-05-22",
    arrival_time: "00:30",
    table_type: "classique",
    source_locale: "fr",
    status: "confirmed",
    created_by_admin: false,
    created_at: "2026-05-01T10:00:00.000Z",
    updated_at: "2026-05-01T10:00:00.000Z",
    ...overrides
  };
}

function sentHtml(): string {
  const payload = sendEmail.mock.calls.at(-1)?.[0] as { html?: string } | undefined;
  return payload?.html ?? "";
}

describe("client reservation emails", () => {
  beforeEach(() => {
    sendEmail.mockReset();
    sendEmail.mockResolvedValue(undefined);
  });

  it("states the next Paris morning when the arrival is after midnight", async () => {
    await sendConfirmationEmail(reservation());
    const html = sentHtml();
    expect(html).toContain("00h30");
    expect(html).toContain("23");
    expect(html.toLowerCase()).toMatch(/sam/);
  });

  it("keeps an evening arrival on the requested night", async () => {
    await sendConfirmationEmail(reservation({ arrival_time: "23:30" }));
    const html = sentHtml();
    expect(html).toContain("23h30");
    expect(html).toContain("22");
    expect(html.toLowerCase()).not.toMatch(/sam/);
  });

  it("uses the same post-midnight arrival in the request-received email", async () => {
    await sendRequestReceivedEmail(reservation({ status: "new" }));
    const html = sentHtml();
    expect(html).toContain("00h30");
    expect(html).toContain("23");
    expect(html.toLowerCase()).toMatch(/sam/);
  });
});

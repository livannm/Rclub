import { OCCASION_TYPES, TABLE_TYPES } from "@/lib/reservations/reservation-schema";
import type { ReservationRequest } from "@/lib/reservations/reservation-schema";
import { formatArrivalDisplay } from "@/lib/reservations/arrival-datetime";
import { formatArrivalTimeLabel } from "@/lib/reservations/arrival-slots";
import { formatRequestedDate } from "@/lib/utils/club-date";
import { formatEventDate } from "@/lib/utils/format-date";
import { getFromEmail, sendEmail } from "./resend-client";

function formatDate(iso?: string): string {
  if (!iso) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return formatRequestedDate(iso, "fr");
  return formatEventDate(iso, "fr");
}

function tableTypeLabel(value?: string): string {
  return TABLE_TYPES.find((t) => t.value === value)?.labelFr ?? "—";
}

function arrivalLabel(reservation: ReservationRequest): string {
  if (!reservation.arrival_time) return "—";
  if (reservation.date_requested) {
    return formatArrivalDisplay(reservation.date_requested, reservation.arrival_time, reservation.source_locale);
  }
  return formatArrivalTimeLabel(reservation.arrival_time);
}

function arrivalRow(reservation: ReservationRequest): string {
  if (!reservation.arrival_time) return "";
  return `
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;width:40%;">Arrivée</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${escapeHtml(arrivalLabel(reservation))}</td>
            </tr>`;
}

function occasionTypeLabel(value?: string): string {
  return OCCASION_TYPES.find((o) => o.value === value)?.labelFr ?? "—";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function requestReceivedHtml(reservation: ReservationRequest): string {
  const date = reservation.date_requested ? formatDate(reservation.date_requested) : "—";

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Réservation prise en compte — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — S T R A S B O U R G</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Réservation prise en compte</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Bonjour ${escapeHtml(reservation.full_name)},</p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">
            Votre réservation a bien été prise en compte. Nous vous attendons au Rclub. Voici le récapitulatif :
          </p>

          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #2a2218;border-radius:2px;margin-bottom:24px;">
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;width:40%;">Date souhaitée</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${date}</td>
            </tr>
            ${arrivalRow(reservation)}
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;">Personnes</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;">${reservation.guest_count}</td>
            </tr>
          </table>

          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">À très bientôt,<br><span style="color:#c9a84c;">L'équipe Rclub</span></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function confirmationHtml(reservation: ReservationRequest): string {
  const date = reservation.date_requested
    ? formatDate(reservation.date_requested)
    : reservation.confirmed_at
      ? formatDate(reservation.confirmed_at)
      : "—";

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Confirmation de réservation — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — S T R A S B O U R G</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Réservation confirmée</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Bonjour ${reservation.full_name},</p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">Nous avons le plaisir de confirmer votre réservation au Rclub. Voici le récapitulatif :</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #2a2218;border-radius:2px;margin-bottom:24px;">
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;width:40%;">Nom</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${reservation.full_name}</td>
            </tr>
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;">Date</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${date}</td>
            </tr>
            ${arrivalRow(reservation)}
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;">Personnes</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;">${reservation.guest_count}</td>
            </tr>
          </table>

          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">À très bientôt,<br><span style="color:#c9a84c;">L'équipe Rclub</span></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function refusalHtml(reservation: ReservationRequest): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Demande de réservation — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — S T R A S B O U R G</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Suite à votre demande</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Bonjour ${reservation.full_name},</p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">
            Nous vous remercions de l'intérêt que vous portez au Rclub.<br>
            Après examen de votre demande, nous ne sommes malheureusement pas en mesure de vous proposer une réservation pour cette date.
          </p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">
            N'hésitez pas à nous recontacter pour une prochaine soirée.
          </p>
          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">Cordialement,<br><span style="color:#c9a84c;">L'équipe Rclub</span></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function cancellationHtml(reservation: ReservationRequest): string {
  const date = reservation.date_requested ? formatDate(reservation.date_requested) : "—";
  const arrival = reservation.arrival_time ? ` (arrivée ${escapeHtml(arrivalLabel(reservation))})` : "";

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Annulation de votre réservation — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — S T R A S B O U R G</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Votre réservation a été annulée</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Bonjour ${reservation.full_name},</p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">
            Nous sommes au regret de vous informer que votre réservation prévue le <strong style="color:#f0e6c8;">${date}</strong>${arrival} pour ${reservation.guest_count} personne${reservation.guest_count > 1 ? "s" : ""} a dû être annulée.
          </p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">
            Nous nous excusons sincèrement pour la gêne occasionnée. Notre équipe reste à votre disposition pour vous proposer une nouvelle date dès que possible.
          </p>
          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">À très bientôt,<br><span style="color:#c9a84c;">L'équipe Rclub</span></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function updateHtml(reservation: ReservationRequest): string {
  const date = reservation.date_requested ? formatDate(reservation.date_requested) : "—";

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Mise à jour de votre réservation — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — S T R A S B O U R G</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Votre réservation mise à jour</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Bonjour ${reservation.full_name},</p>
          <p style="margin:0 0 24px;font-size:14px;color:#b89c6a;line-height:1.6;">Votre réservation a été modifiée. Voici les nouvelles informations :</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #2a2218;border-radius:2px;margin-bottom:24px;">
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;width:40%;">Nom</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${reservation.full_name}</td>
            </tr>
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;border-bottom:1px solid #2a2218;">Date</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;border-bottom:1px solid #2a2218;">${date}</td>
            </tr>
            ${arrivalRow(reservation)}
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;">Personnes</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;">${reservation.guest_count}</td>
            </tr>
          </table>

          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">À très bientôt,<br><span style="color:#c9a84c;">L'équipe Rclub</span></p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function adminRecapHtml(reservation: ReservationRequest): string {
  const date = reservation.date_requested ? formatDate(reservation.date_requested) : "—";
  const rows: Array<[string, string]> = [
    ["Nom", reservation.full_name],
    ["Email", reservation.email],
    ["Téléphone", reservation.phone],
    ["Date souhaitée", date],
    ["Arrivée", arrivalLabel(reservation)],
    ["Personnes", String(reservation.guest_count)],
    ["Type de table", tableTypeLabel(reservation.table_type)],
    ["Occasion", occasionTypeLabel(reservation.occasion_type)],
    ["Message", reservation.message || "—"]
  ];

  const rowsHtml = rows
    .map(
      ([label, value], index) => `
            <tr>
              <td style="padding:12px 16px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#8a7a60;${index < rows.length - 1 ? "border-bottom:1px solid #2a2218;" : ""}width:40%;">${label}</td>
              <td style="padding:12px 16px;font-size:14px;color:#f0e6c8;${index < rows.length - 1 ? "border-bottom:1px solid #2a2218;" : ""}">${escapeHtml(value)}</td>
            </tr>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Nouvelle demande de réservation — Rclub</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:sans-serif;color:#f0e6c8;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #2a2218;border-radius:2px;overflow:hidden;">
        <tr><td style="background:#0d0c09;padding:28px 32px;border-bottom:1px solid #2a2218;">
          <p style="margin:0;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#c9a84c;">R C L U B — A D M I N</p>
        </td></tr>
        <tr><td style="padding:32px 32px 24px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.02em;color:#f0e6c8;">Nouvelle demande de réservation</h1>
          <p style="margin:0 0 24px;font-size:14px;color:#8a7a60;line-height:1.6;">Une demande vient d'être soumise depuis le site. Récapitulatif :</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #2a2218;border-radius:2px;margin-bottom:24px;">${rowsHtml}
          </table>
          <p style="margin:0;font-size:13px;color:#8a7a60;line-height:1.6;">Traitez la demande depuis l'espace admin.</p>
        </td></tr>
        <tr><td style="padding:16px 32px;border-top:1px solid #2a2218;font-size:11px;color:#4a3f2a;text-align:center;">
          24 Place des Halles, 67000 Strasbourg
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendRequestReceivedEmail(reservation: ReservationRequest): Promise<void> {
  await sendEmail({
    from: getFromEmail(),
    to: reservation.email,
    subject: "Votre réservation au Rclub a bien été prise en compte",
    html: requestReceivedHtml(reservation)
  });
}

export async function sendConfirmationEmail(reservation: ReservationRequest): Promise<void> {
  await sendEmail({
    from: getFromEmail(),
    to: reservation.email,
    subject: "Votre réservation au Rclub est confirmée",
    html: confirmationHtml(reservation)
  });
}

export async function sendRefusalEmail(reservation: ReservationRequest): Promise<void> {
  await sendEmail({
    from: getFromEmail(),
    to: reservation.email,
    subject: "Suite à votre demande de réservation — Rclub",
    html: refusalHtml(reservation)
  });
}

export async function sendCancellationEmail(reservation: ReservationRequest): Promise<void> {
  await sendEmail({
    from: getFromEmail(),
    to: reservation.email,
    subject: "Annulation de votre réservation au Rclub",
    html: cancellationHtml(reservation)
  });
}

export async function sendUpdateEmail(reservation: ReservationRequest): Promise<void> {
  await sendEmail({
    from: getFromEmail(),
    to: reservation.email,
    subject: "Votre réservation au Rclub a été mise à jour",
    html: updateHtml(reservation)
  });
}

/**
 * Notifies configured club recipients of a new reservation request submitted
 * from the public site. Uses the admin email list when set, otherwise
 * `RESEND_CONTACT_TO`. No-op (logs a warning) when no recipient is configured.
 */
export async function sendNewReservationAdminEmail(
  reservation: ReservationRequest,
  recipients: string[]
): Promise<void> {
  if (recipients.length === 0) {
    console.warn(
      "[email] Aucun destinataire configuré — email de récap admin non envoyé."
    );
    return;
  }

  const subject = `Nouvelle réservation — ${reservation.full_name} (${reservation.guest_count} p.)`;
  const html = adminRecapHtml(reservation);

  await Promise.all(
    recipients.map((to) =>
      sendEmail({
        from: getFromEmail(),
        to,
        replyTo: reservation.email,
        subject,
        html
      })
    )
  );
}

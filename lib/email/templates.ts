import { APP_NAME, appUrl } from "../config";
import type { EmailMessage } from "./index";

function htmlWrap(bodyText: string): string {
  const paragraphs = bodyText
    .split("\n\n")
    .map((p) => `<p style="margin:0 0 16px 0;">${p.replace(/\n/g, "<br/>")}</p>`)
    .join("");
  return `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.6;color:#1a2433;max-width:600px;margin:0 auto;padding:24px;">
  <h2 style="color:#0f4b45;">${APP_NAME}</h2>
  ${paragraphs}
  <hr style="border:none;border-top:1px solid #ddd;margin:24px 0;"/>
  <p style="font-size:13px;color:#667;">You received this because you have an account on ${APP_NAME}. ${APP_NAME} is a marketplace, not a law firm or broker; nothing in this email is legal, tax, or financial advice.</p>
</body></html>`;
}

function make(to: string, subject: string, text: string): EmailMessage {
  return { to, subject, text, html: htmlWrap(text) };
}

export function magicLinkEmail(to: string, url: string): EmailMessage {
  return make(
    to,
    `Your sign-in link for ${APP_NAME}`,
    `Hello,\n\nClick this link to sign in to ${APP_NAME}:\n\n${url}\n\nThis link works once and expires in 24 hours. If you didn't ask for it, you can safely ignore this email.`,
  );
}

export function welcomeEmail(to: string, name: string, role: string): EmailMessage {
  const next =
    role === "SELLER"
      ? `Your next step: create your listing at ${appUrl()}/sell. It takes about 15 minutes and you can save and come back anytime.`
      : `Your next step: browse businesses at ${appUrl()}/listings and save a search so we can email you when new matches appear.`;
  return make(
    to,
    `Welcome to ${APP_NAME}`,
    `Hi ${name},\n\nWelcome! ${APP_NAME} helps longtime business owners hand their business to a trustworthy individual buyer - with plain-language steps and seller financing support built in.\n\n${next}\n\nQuestions? Just reply to this email or use the "Talk to a person" button in the app.`,
  );
}

export function ndaRequestedEmail(
  to: string,
  buyerName: string,
  listingTitle: string,
): EmailMessage {
  return make(
    to,
    `${buyerName} asked to see the details of "${listingTitle}"`,
    `Good news - a buyer is interested in your business.\n\n${buyerName} asked to sign a confidentiality agreement (NDA) to see the private details of "${listingTitle}".\n\nOnce they sign, they can view your documents and contact you. You don't need to do anything right now - we'll let you know when they sign.\n\nSee your listing activity: ${appUrl()}/dashboard`,
  );
}

export function ndaSignedSellerEmail(
  to: string,
  buyerName: string,
  listingTitle: string,
): EmailMessage {
  return make(
    to,
    `${buyerName} signed the NDA for "${listingTitle}"`,
    `${buyerName} signed the confidentiality agreement for "${listingTitle}".\n\nThey can now see your uploaded documents and full business details, and they may reach out through the site.\n\nTip: buyers who hear back within a day are far more likely to move forward.\n\nSee activity: ${appUrl()}/dashboard`,
  );
}

export function ndaSignedBuyerEmail(
  to: string,
  listingTitle: string,
  dataRoomUrl: string,
): EmailMessage {
  return make(
    to,
    `You're in - the data room for "${listingTitle}" is open`,
    `You signed the confidentiality agreement for "${listingTitle}".\n\nYou can now review the seller's documents and full details here:\n\n${dataRoomUrl}\n\nWhen you're ready, you can send the seller a message or make a written offer (Letter of Intent) right from that page.`,
  );
}

export function loiReceivedEmail(
  to: string,
  buyerName: string,
  listingTitle: string,
  loiUrl: string,
): EmailMessage {
  return make(
    to,
    `You received an offer for "${listingTitle}"`,
    `${buyerName} sent you a written offer (Letter of Intent) for "${listingTitle}".\n\nRead it, then accept and sign, suggest changes, or decline:\n\n${loiUrl}\n\nAn LOI is mostly non-binding - it sets the price and terms you'll both work from while the buyer verifies the details.`,
  );
}

export function loiCounterEmail(
  to: string,
  listingTitle: string,
  loiUrl: string,
): EmailMessage {
  return make(
    to,
    `The seller suggested changes to your offer for "${listingTitle}"`,
    `The seller reviewed your offer for "${listingTitle}" and suggested different terms.\n\nSee what changed and respond here:\n\n${loiUrl}`,
  );
}

export function loiSignedEmail(
  to: string,
  listingTitle: string,
  dealRoomUrl: string,
): EmailMessage {
  return make(
    to,
    `Your Letter of Intent for "${listingTitle}" is signed by both sides`,
    `Congratulations - both you and the other party signed the Letter of Intent for "${listingTitle}".\n\nWe opened a deal room with a step-by-step checklist for due diligence, escrow, and handover:\n\n${dealRoomUrl}\n\nA signed copy of the LOI (PDF) is stored there for both of you.`,
  );
}

export function dealStageEmail(
  to: string,
  listingTitle: string,
  stageLabel: string,
  dealRoomUrl: string,
): EmailMessage {
  return make(
    to,
    `Deal update for "${listingTitle}": now in ${stageLabel}`,
    `Your deal for "${listingTitle}" moved to the "${stageLabel}" stage.\n\nSee what needs to happen next:\n\n${dealRoomUrl}`,
  );
}

export function listingReminderEmail(
  to: string,
  listingTitle: string,
  step: number,
  editUrl: string,
): EmailMessage {
  return make(
    to,
    `Your listing "${listingTitle}" is almost ready`,
    `You started a listing for "${listingTitle}" and saved your progress at step ${step} of 6.\n\nPick up right where you left off - it only takes a few more minutes:\n\n${editUrl}\n\nNeed a hand? Reply to this email or use the "Talk to a person" button and we'll help you finish it.`,
  );
}

export function savedSearchAlertEmail(
  to: string,
  searchName: string,
  listings: Array<{ title: string; url: string; price: string }>,
): EmailMessage {
  const lines = listings
    .map((l) => `- ${l.title} (asking ${l.price})\n  ${l.url}`)
    .join("\n\n");
  return make(
    to,
    `${listings.length} new ${listings.length === 1 ? "business matches" : "businesses match"} your search "${searchName}"`,
    `New businesses were just listed that match your saved search "${searchName}":\n\n${lines}\n\nSee all matches: ${appUrl()}/listings`,
  );
}

export function listingSubmittedEmail(
  to: string,
  listingTitle: string,
  pendingReview: boolean,
): EmailMessage {
  return make(
    to,
    pendingReview
      ? `"${listingTitle}" was submitted for review`
      : `"${listingTitle}" is now live`,
    pendingReview
      ? `Thanks - your listing "${listingTitle}" was submitted.\n\nOur team reviews every listing before it goes live, usually within one business day. We'll email you the moment it's published.`
      : `Your listing "${listingTitle}" is now live and visible to buyers.\n\nWe'll email you whenever a buyer asks to sign an NDA or sends an offer.\n\nManage your listing: ${appUrl()}/dashboard`,
  );
}

export function listingApprovedEmail(to: string, listingTitle: string): EmailMessage {
  return make(
    to,
    `"${listingTitle}" is now live`,
    `Good news - your listing "${listingTitle}" passed review and is now visible to buyers.\n\nWe'll email you whenever a buyer asks to sign an NDA or sends an offer.\n\nManage your listing: ${appUrl()}/dashboard`,
  );
}

export function conciergeConfirmEmail(to: string, name: string): EmailMessage {
  return make(
    to,
    `We got your message - a real person will call you`,
    `Hi ${name},\n\nThanks for reaching out. A member of our concierge team will contact you within one business day.\n\nNo question is too small - selling a business is a big deal and you don't have to figure it out alone.`,
  );
}

export function dataRoomMessageEmail(
  to: string,
  fromName: string,
  fromEmail: string,
  listingTitle: string,
  subject: string,
  message: string,
): EmailMessage {
  return make(
    to,
    `Message about "${listingTitle}": ${subject}`,
    `${fromName} (${fromEmail}) sent you a message about "${listingTitle}" through the data room:\n\n"${message}"\n\nYou can reply directly to their email address: ${fromEmail}`,
  );
}

# Henry Does YouTube: website and launch handover

This repo is the website for Henry Halford's YouTube strategy business, "Henry Does YouTube".
It is served by GitHub Pages at **https://youtube.submissionmedia.com** (see `CNAME`).

## Don't break these
- **submissionmedia.com (the root) and www are a different, live site**: the Submission Media video-ads agency, served by a Cloudflare Worker called `submission-media`. Never point the root domain or www at this repo.
- DNS lives in Cloudflare. The only record for this site is `CNAME youtube → hhalford.github.io`, set to **DNS only** (grey cloud). Leave the MX, DKIM, SPF and DMARC records alone (email runs on livemail/Fasthosts, and Mailchimp DKIM is set up).
- Never invent stats, testimonials or client results. Private case studies stay anonymous. Real proof: Henry's own jiu-jitsu channel (@henryhalfordbjj) had 21 videos and about 235k views in Dec 2026 (65.8k on "How to Learn Jiu-Jitsu Faster Than Everyone in Your Gym", 87% of views from 6 long videos).
- No prices anywhere on the site. Every call to action is "Book a call".

## Files
- `index.html`: the landing page. Structure follows two pages Henry likes, story-os.ai/launch-room and editoracademy.com/masterclass: an eyebrow line, a result-first headline, a framed proof panel where a sales video will go later, "Book a free call", a proof bar, "Does this sound like you?", his story, the Viewer-to-Client System, the first 90 days, what's included, the offer and guarantee, FAQ, and booking.
- `tools/index.html`: free AI tools page. five copy-paste prompts (Channel Doctor, Title Machine, Hook Writer, Thumbnail Brief, Repurposer), each in a `prompts` object in the script with one shared copy button handler (`data-p` → `#p-<key>`), plus an on-brand email signup that posts to Mailchimp by JSONP. To add a tool: add a section like the others, a key in `prompts` and a row in `packs`. Every prompt ends with the same "Book a free 20-minute call" line.
- `swipe/index.html`: the Coach's Title and Thumbnail Swipe File (40 title formats, 10 thumbnail layouts), the email magnet. It's `noindex` and not in the nav: the /tools signup reveals the link after a successful signup, and welcome email 1 links to it. Same CSS as /tools.
- All pages are single self-contained HTML files with inline CSS and JS. No build step.

## Brand
- Colours: paper `#F7F5F0`, ink `#111111`, accent ultraviolet `#6C4BFF`, accent for small text `#4B2FD6`, tint `#EEEAFF`, line `#E4E0D8`, deep paper `#EFECE5`. Text on the accent is always white. (Orange `#F04E12` was retired on 3 Dec 2026.)
- Type: Bricolage Grotesque for headings, Inter for body.
- Motif: a video progress bar (accent fill and a scrubber dot). It's the only pattern.
- Voice: direct, British spelling, plain words, no hype, "a mate not an agency". Core line: "Views don't pay you. The right viewers do."

## Integrations
- Booking: Calendly event "Free YouTube call" (20 min, Google Meet, one required question "What do you sell?"): https://calendly.com/henry-submissionmedia/free-youtube-call. Made 6 Dec 2026 on the `henry-submissionmedia` account, which has Google Calendar connected and shows "Henry Halford". Don't change that account's URL: Submission Media links use it. The old `calendly.com/fanxcel/...` link is dead ("calendar unavailable"); leave that account alone.
- Email: Mailchimp audience "Henry Does YouTube". The form action URL is the `MC` constant in `tools/index.html`. There's no double opt-in, and Henry gets an email for each new subscriber.
- Hosting: GitHub Pages from `main` / root.
- Link tags (added 6 Dec 2026, on `tools-v1`): every YouTube description link carries `?utm_source=youtube&utm_content=vNN`, where NN is the video number. A script at the bottom of each page copies any `utm_*` tags onto the Calendly links and onto links to the other pages, and keeps them for the tab (sessionStorage), so each Calendly booking shows which video sent it. There are no site analytics: the DNS record is grey-cloud and no beacon is on the pages, so page visits aren't counted anywhere yet.

## Offer (for copy)
- Full System: done-for-you ideas, packaging, editing and pipeline. 3-month minimum, then 30 days' notice. Two founding spots for January 2027.
- Packaging and Strategy: for clients who already have an editor.
- Guarantee: post the videos on schedule for 90 days. If they don't average more views per video than the previous 90 days, full refund.
- Lead magnet: the Channel Doctor prompt (Instagram keyword DOCTOR). The call is the upgrade.

## Open items
1. Done 3 Dec 2026: the site is live over HTTPS and Enforce HTTPS is on. The copy button and Mailchimp signup were tested on the live /tools page.
2. Done 6 Dec 2026 (on `tools-v1`): the booking button now points at the working `henry-submissionmedia` event. It goes live when `tools-v1` is merged into `main` and pushed.
3. Done 6 Dec 2026: the booking page shows "Henry Halford", not Fanxcel.
4. Record a 3–5 minute sales video and put it in the hero `.frame`. Add a photo of Henry and real testimonials when he sends them.
5. Done 3 Dec 2026 (branch `tools-v1`): Title Machine, Hook Writer, Thumbnail Brief and Repurposer are live as prompts on /tools once merged.
6. Content plan: daily Miro-board YouTube videos, 2 reels a day, LinkedIn after 24 Dec. The 64-idea video bank is in the claude.ai doc linked below.

## Related docs (claude.ai)
- Competitor scan and 64 video ideas: https://claude.ai/artifact/8C5ZgY7xfb2zHGFMG9FPJo
- Channel Doctor prompt and test run: https://claude.ai/artifact/Q5jFQu6f9vjmZzuPPHRvji
- Brand kit: https://claude.ai/artifact/2U5mK6SNwz4VaGUDkmMhrk
- Brand assets (thumbnail, carousel, teardown card): https://claude.ai/artifact/SudZTB4ZEfgV5J1h8vCHu3
- Business plan: https://claude.ai/artifact/CZn2468tHme2Z22oqrKMoU
- Service agreement (refund guarantee): https://claude.ai/artifact/6CXBTt15b25n8cE2qvtmfG

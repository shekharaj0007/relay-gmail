import type { Template } from "@/lib/types";

export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: "tpl-hr-intro",
    name: "HR introduction",
    subject: "Exploring opportunities at {{company}}",
    body: `Hi {{firstName}},

I hope you are doing well.

My name is [Your Name], and I am reaching out to explore current or upcoming openings at {{company}}. I have attached my resume for your review.

I would be grateful for a chance to speak about how I could contribute to your team. Thank you for your time.

Best regards,
[Your Name]
[Phone]`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tpl-follow-up",
    name: "Polite follow-up",
    subject: "Following up on my earlier note",
    body: `Hi {{firstName}},

I wanted to follow up on my previous email regarding opportunities at {{company}}.

I remain very interested and would welcome any update you can share. Thank you again for your time.

Best regards,
[Your Name]`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

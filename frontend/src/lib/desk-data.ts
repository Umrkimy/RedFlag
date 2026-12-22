import type { Schemas } from "@/lib/api/client";

export type Spot = Schemas["EvidenceOut"]["spot"];
export type CharacterId = "victim" | "friend" | "group_member";

export const characters = [
  { id: "victim", name: "Aina", role: "Student who applied for the job" },
  { id: "friend", name: "Danial", role: "Friend who shared the job ad" },
  { id: "group_member", name: "Mira", role: "Member of the task group" },
] as const;

export type Character = (typeof characters)[number];

export const phoneApps: { spot: Spot; label: string; color: string }[] = [
  { spot: "whatsapp", label: "WhatsApp", color: "#25a35a" },
  { spot: "instagram", label: "Instagram", color: "#c13584" },
  { spot: "telegram", label: "Telegram", color: "#2a9fd8" },
  { spot: "messages", label: "Messages", color: "#34c759" },
  { spot: "gallery", label: "Photos", color: "#f2a33a" },
  { spot: "bank", label: "Bank Seri", color: "#1f4e8c" },
];

export const bankHistory = [
  { label: "PTPTN disbursement", amount: "+RM1,500.00", date: "02 Mar" },
  { label: "GrabFood", amount: "−RM18.50", date: "04 Mar" },
  { label: "Touch ’n Go reload", amount: "−RM30.00", date: "06 Mar" },
];

export const deskPapers = [
  {
    id: "student_id",
    title: "Student ID card",
    body: "UNIVERSITI KUALA LUMPUR\nAINA BINTI ROSLAN\nBachelor of Software Engineering\nDate of birth: 14 July 2005",
  },
  {
    id: "sticky",
    title: "Sticky note",
    body: "laptop pw = my bday\n(DDMM)",
  },
  {
    id: "timetable",
    title: "Class timetable",
    body: "Mon 9:00 Software Testing\nTue 14:00 Mobile App Dev\nThu 10:00 Project Management\nFri 8:00 Database Systems",
  },
  {
    id: "notes",
    title: "Lecture notes",
    body: "Requirements → design → build → test\nAsk lecturer about the assignment deadline!!",
  },
];

export const laptopMail = [
  { from: "UniKL Student Affairs", time: "9:02 AM", subject: "Reminder: semester fee due 31 March", body: "Please settle your semester fee through the official student portal only." },
  { from: "MyJobPortal", time: "Yesterday", subject: "10 new part-time jobs for you", body: "Log in to see jobs that match your profile. Real employers will never ask you to pay a fee to apply." },
  { from: "Lecturer, Software Testing", time: "Monday", subject: "Assignment 2 brief", body: "Submit your test plan through the learning portal by week 12." },
];

export const laptopFiles = [
  { name: "Assignment2_TestPlan.docx", size: "84 KB", preview: "Software Testing, Assignment 2\nTest plan draft\n1. Scope\n2. Test items\n3. Approach (to do)" },
  { name: "resume_aina_2026.pdf", size: "132 KB", preview: "AINA BINTI ROSLAN\nBachelor of Software Engineering student\nSkills: Java, HTML, Canva\nLooking for: part-time work" },
  { name: "budget_march.xlsx", size: "12 KB", preview: "March budget\nPTPTN in: RM1,500\nFood: RM400\nTransport: RM120\nLeft: RM980" },
];

export const browserHistory = [
  { title: "Learning portal: Software Testing", url: "learning.unikl.edu.my" },
  { title: "Nexora Media careers", url: "nexora-job.link" },
];

export const suggestions: Record<CharacterId, { text: string; needs?: string }[]> = {
  victim: [
    { text: "How did you find this job?" },
    { text: "Did you pay anything to start?" },
    { text: "Who did you send the money to?", needs: "ev_bank_transfer_receipt" },
    { text: "Why didn’t you tell anyone?", needs: "ev_recruiter_chat_screenshot" },
  ],
  friend: [
    { text: "Did you share the job ad?" },
    { text: "Did you get anything for sharing it?" },
    { text: "What is this referral link?", needs: "ev_danial_story" },
    { text: "Why are you on the referral leaderboard?", needs: "ev_referral_message" },
  ],
  group_member: [
    { text: "How much have you earned?" },
    { text: "Have you withdrawn any money?" },
    { text: "Why are your withdrawals so small?", needs: "ev_payout_history" },
    { text: "What is the VIP upgrade?", needs: "ev_vip_upgrade_receipt" },
  ],
};

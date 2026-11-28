// Sample inbox for demo mode — a realistic mix of emails that matter and noise that doesn't.
// MailMate's on-device triage decides which become reminders. Nothing here is real.
const hoursAgo = h => Date.now() - h * 3600_000;

export const demoEmails = [
  {
    id: "d1",
    from: "admissions@unilag.edu.ng",
    fromName: "University of Lagos Admissions",
    subject: "Admission offer — action required by Friday",
    body: "Congratulations! You have been offered provisional admission to study Computer Science. To accept, log in to the portal and pay the acceptance fee of ₦50,000 before 5:00 PM this Friday. Offers not accepted by the deadline are withdrawn.",
    receivedAt: hoursAgo(2),
    hasAttachment: true
  },
  {
    id: "d2",
    from: "alerts@firstbank.com",
    fromName: "First Bank",
    subject: "Security alert: new sign-in to your account",
    body: "We noticed a new sign-in to your online banking from a device in Abuja. If this was you, no action is needed. If not, reset your password immediately and contact support.",
    receivedAt: hoursAgo(5)
  },
  {
    id: "d3",
    from: "no-reply@shopmax.com",
    fromName: "ShopMax",
    subject: "🔥 70% OFF everything this weekend only!",
    body: "Our biggest sale of the year is here. Shop thousands of deals before they're gone. Free shipping on orders over ₦10,000. Shop now and save big!",
    receivedAt: hoursAgo(6)
  },
  {
    id: "d4",
    from: "grace.okafor@brightfutures.org",
    fromName: "Grace Okafor",
    subject: "Scholarship interview — please confirm your slot",
    body: "Hello, you've been shortlisted for the BrightFutures scholarship. Please confirm whether you can attend a 20-minute interview next Tuesday at 10am. Reply with yes or no, and let us know if you need to reschedule.",
    receivedAt: hoursAgo(9)
  },
  {
    id: "d5",
    from: "newsletter@techweekly.com",
    fromName: "Tech Weekly",
    subject: "This week in tech: 10 stories you should read",
    body: "Here are the top stories from the world of technology this week, including new phones, AI updates, and startup funding rounds. Click to read more on our website.",
    receivedAt: hoursAgo(11)
  },
  {
    id: "d6",
    from: "billing@skylinehosting.com",
    fromName: "Skyline Hosting",
    subject: "Invoice #4821 — payment overdue",
    body: "This is a reminder that invoice #4821 for ₦18,500 is now 3 days overdue. Please settle the outstanding balance within 48 hours to avoid suspension of your hosting service.",
    receivedAt: hoursAgo(14)
  },
  {
    id: "d7",
    from: "noreply@socialapp.com",
    fromName: "SocialApp",
    subject: "You have 3 new followers",
    body: "Your profile is getting popular! You have 3 new followers this week. Log in to see who they are and connect with them.",
    receivedAt: hoursAgo(18)
  },
  {
    id: "d8",
    from: "hr@novatech.io",
    fromName: "NovaTech HR",
    subject: "Your interview feedback and next steps",
    body: "Thank you for interviewing with us. We'd like to move you to the final round. Please let us know your availability this week and sign the attached NDA before the meeting.",
    receivedAt: hoursAgo(22),
    hasAttachment: true
  }
];

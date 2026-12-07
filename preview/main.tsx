// Client-only entry used to bundle a self-contained HTML preview of the dashboard.
import { createRoot } from "react-dom/client"

import { FeedbackDashboard } from "@/components/dashboard/feedback-dashboard"

createRoot(document.getElementById("root")!).render(<FeedbackDashboard />)

# Sadia Dashboard

Sadia is an intelligent irrigation monitoring dashboard for small-scale farmers. It displays real-time telemetry, historical data, and calculates an intelligent Crop Stress Index.

## Features

-   **Real-Time Dashboard**: Live soil moisture, temperature, and humidity tracking.
-   **Intelligent Insights**: Dynamic Crop Stress Index calculations indicating irrigation needs.
-   **Historical Trends**: Interactive charts showing soil moisture over time.
-   **Sustainability Metrics**: Derived stats on water efficiency and crop health.

## Technologies Used

-   Next.js 14 (App Router)
-   React
-   TypeScript
-   Tailwind CSS
-   Firebase Realtime Database
-   Chart.js / react-chartjs-2

## Getting Started

1.  **Clone the repository:**
    \`\`\`bash
    git clone <repository-url>
    cd sadia
    \`\`\`

2.  **Install dependencies:**
    \`\`\`bash
    npm install
    \`\`\`

3.  **Configure Environment Variables:**
    Create a \`.env.local\` file in the root directory and add your Firebase credentials:
    \`\`\`env
    NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
    NEXT_PUBLIC_FIREBASE_DATABASE_URL=your_database_url
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
    NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
    \`\`\`

4.  **Run the development server:**
    \`\`\`bash
    npm run dev
    \`\`\`
    Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Firebase Database Structure

The app expects the following Realtime Database structure:

\`\`\`json
{
  "farms": {
    "farm1": {
      "live": {
        "soil_moisture": 45,
        "temperature": 26,
        "humidity": 60,
        "timestamp": 1709400000000
      },
      "history": {
        "pushId1": {
          "soil_moisture": 42,
          "temperature": 25,
          "humidity": 58,
          "timestamp": 1709390000000
        }
      }
    }
  }
}
\`\`\`

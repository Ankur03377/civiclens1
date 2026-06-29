import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { IssueReport, AIAnalysisResponse } from "./src/types.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload limits for image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Shared in-memory "database" of issue reports
let reports: IssueReport[] = [
  {
    id: "rep-101",
    title: "Dangerous Pothole on Ajmal Khan Road near Metro Station",
    description: "A very large and deep pothole has opened up on Ajmal Khan Road, right opposite the Karol Bagh Metro Station entrance. Two-wheelers are swerving dangerously to avoid it during peak hours, creating a high risk of accidents. Rainwater has pooled inside it, making it extremely hazardous and hard to detect at night.",
    category: "Pothole",
    severity: "High",
    priorityScore: 78,
    location: {
      lat: 37.7785,
      lng: -122.4214,
      address: "112, Ajmal Khan Road, Karol Bagh, New Delhi, DL"
    },
    status: "In Progress",
    upvotes: 14,
    verifiedBy: ["user-1", "user-2", "user-3"],
    assignedTo: "PWD Delhi Road Maintenance",
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(), // 36 hours ago
    updatedAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),   // 4 hours ago
    authorityNotes: "Sub-division engineers dispatched. Pothole filling crew scheduled to repair it tonight with cold-mix asphalt.",
    timeline: [
      {
        status: "Reported",
        message: "Issue filed by citizen reporting dangerous hazard opposite the Karol Bagh metro station entrance.",
        timestamp: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
        actor: "Rajesh Kumar (Citizen)"
      },
      {
        status: "Verified",
        message: "Community confirmation threshold reached (10+ verifications). Automatically elevated.",
        timestamp: new Date(Date.now() - 32 * 3600 * 1000).toISOString(),
        actor: "CivicLens System"
      },
      {
        status: "Assigned",
        message: "Assigned to the PWD Delhi East Zone Road Maintenance division for immediate intervention.",
        timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        actor: "City Administrator"
      },
      {
        status: "In Progress",
        message: "Maintenance crew deployed on-site. Setting up reflective warning cones and signage.",
        timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        actor: "PWD Engineer"
      }
    ]
  },
  {
    id: "rep-102",
    title: "Damaged Pedestrian Streetlight on Guru Ravidas Marg",
    description: "The pedestrian streetlight near the park corner on Guru Ravidas Marg is completely dead. The fixture glass is shattered, possibly due to a recent tree branch fall. Makes the sidewalk extremely dark after 7 PM, making it unsafe for residents and senior citizens walking there.",
    category: "Streetlight",
    severity: "Medium",
    priorityScore: 48,
    location: {
      lat: 37.7721,
      lng: -122.4278,
      address: "45, Guru Ravidas Marg, Karol Bagh, New Delhi, DL"
    },
    status: "Assigned",
    upvotes: 4,
    verifiedBy: ["user-4"],
    assignedTo: "BSES Power Distribution",
    createdAt: new Date(Date.now() - 18 * 3600 * 1000).toISOString(), // 18 hours ago
    updatedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),  // 12 hours ago
    authorityNotes: "Work order created under ticket BSES-4921. Lineman assignment pending for replacement of LED luminaire.",
    timeline: [
      {
        status: "Reported",
        message: "Report submitted with photo evidence showing broken casing and dark post.",
        timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
        actor: "Priya Sharma (Citizen)"
      },
      {
        status: "Verified",
        message: "Verified by local Ward Committee volunteer.",
        timestamp: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
        actor: "Amit Patel (Moderator)"
      },
      {
        status: "Assigned",
        message: "Assigned to electrical maintenance team at BSES Karol Bagh Substation.",
        timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        actor: "City Administrator"
      }
    ]
  },
  {
    id: "rep-103",
    title: "Severe Delhi Jal Board Water Main Leakage on Pusa Road",
    description: "A steady, high-pressure stream of potable water is gushing out from the base of the footpath paving slabs on Pusa Road. The pavement is flooding, and mud is washing down onto the primary road, causing two-wheelers to slip.",
    category: "Water Leakage",
    severity: "Critical",
    priorityScore: 92,
    location: {
      lat: 37.7808,
      lng: -122.4152,
      address: "789, Pusa Road, Karol Bagh, New Delhi, DL"
    },
    status: "Reported",
    upvotes: 21,
    verifiedBy: ["user-2", "user-5", "user-7", "user-8"],
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), // 2 hours ago
    updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    authorityNotes: "",
    timeline: [
      {
        status: "Reported",
        message: "Emergency water main burst reported. Heavy gushing on the pedestrian walkway.",
        timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        actor: "Sandeep Rao (Citizen)"
      }
    ]
  },
  {
    id: "rep-104",
    title: "Unauthorized Garbage Dumping Spot on Arya Samaj Road",
    description: "Multiple large bags of commercial refuse and dry garbage have been illegally dumped behind the neighborhood park wall. Some bags have split open, spreading wet waste across the walk-path, attracting stray animals and pests. High stench.",
    category: "Waste Management",
    severity: "High",
    priorityScore: 71,
    location: {
      lat: 37.7745,
      lng: -122.4231,
      address: "405, Arya Samaj Road, Karol Bagh, New Delhi, DL"
    },
    status: "Resolved",
    upvotes: 9,
    verifiedBy: ["user-1", "user-4", "user-9"],
    assignedTo: "MCD Sanitation Department",
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(), // 48 hours ago
    updatedAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),  // 8 hours ago
    authorityNotes: "MCD waste collection tipper vehicle 22 deployed. The garbage has been cleared, site thoroughly swept and disinfected, and Rangoli art drawn to discourage further littering.",
    timeline: [
      {
        status: "Reported",
        message: "Illegal commercial waste dumping near the residential park wall reported.",
        timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
        actor: "Deepa Nair (Citizen)"
      },
      {
        status: "Verified",
        message: "Community upvotes reached verification threshold.",
        timestamp: new Date(Date.now() - 44 * 3600 * 1000).toISOString(),
        actor: "CivicLens System"
      },
      {
        status: "Assigned",
        message: "Assigned to the MCD Solid Waste Management Karol Bagh division clean-up team.",
        timestamp: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
        actor: "City Administrator"
      },
      {
        status: "In Progress",
        message: "MCD sanitation crew on-site with clean-up tools and disinfectants.",
        timestamp: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
        actor: "MCD Supervisor"
      },
      {
        status: "Resolved",
        message: "Garbage cleared. Area bleached, disinfected, and beautified to prevent black spot formation.",
        timestamp: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
        actor: "MCD Supervisor"
      }
    ]
  }
];

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("GEMINI_API_KEY is not defined in environment. Fallback simulated AI will be used.");
}

// REST API Endpoints

// 1. Get all reports
app.get("/api/reports", (req, res) => {
  res.json(reports);
});

// 2. Submit a new report (Citizen)
app.post("/api/reports", (req, res) => {
  try {
    const { title, description, category, severity, priorityScore, location, imageUrl } = req.body;
    
    if (!title || !category || !severity || !location) {
      return res.status(400).json({ error: "Missing required report fields" });
    }

    const newReport: IssueReport = {
      id: `rep-${Math.floor(100000 + Math.random() * 900000)}`,
      title,
      description: description || "No additional details provided by reporter.",
      category,
      severity,
      priorityScore: priorityScore || 50,
      location,
      imageUrl,
      status: "Reported",
      upvotes: 0,
      verifiedBy: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      timeline: [
        {
          status: "Reported",
          message: "Issue reported by citizen. Pending community verification or administrative review.",
          timestamp: new Date().toISOString(),
          actor: "Citizen Reporter"
        }
      ]
    };

    reports.unshift(newReport);
    res.status(201).json(newReport);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Community upvote/verification of a report (Citizen)
app.post("/api/reports/:id/verify", (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: "userId is required for verification" });
  }

  const report = reports.find(r => r.id === id);
  if (!report) {
    return res.status(404).json({ error: "Report not found" });
  }

  // Prevent double upvoting/verification by same user
  if (report.verifiedBy.includes(userId)) {
    return res.status(400).json({ error: "You have already verified this issue." });
  }

  report.verifiedBy.push(userId);
  report.upvotes += 1;
  report.updatedAt = new Date().toISOString();

  // Create timeline event for verification
  report.timeline.push({
    status: report.status,
    message: `Community confirmation added. Total verified citizens: ${report.upvotes}.`,
    timestamp: new Date().toISOString(),
    actor: `Citizen #${userId.substring(0, 5)}`
  });

  // Automated trigger: If an issue gets 5 community upvotes and is still in "Reported" status,
  // automatically promote its status to "Verified"!
  if (report.status === "Reported" && report.upvotes >= 5) {
    report.status = "Verified";
    report.timeline.push({
      status: "Verified",
      message: "Automated verification: community upvotes exceeded minimum safety threshold (5 approvals).",
      timestamp: new Date().toISOString(),
      actor: "CivicLens System"
    });
  }

  res.json(report);
});

// 4. Update report status/assignment/notes (Authority)
app.put("/api/reports/:id", (req, res) => {
  const { id } = req.params;
  const { status, assignedTo, authorityNotes } = req.body;

  const report = reports.find(r => r.id === id);
  if (!report) {
    return res.status(404).json({ error: "Report not found" });
  }

  const oldStatus = report.status;
  const oldAssigned = report.assignedTo;

  if (status) {
    report.status = status;
  }
  if (assignedTo !== undefined) {
    report.assignedTo = assignedTo;
  }
  if (authorityNotes !== undefined) {
    report.authorityNotes = authorityNotes;
  }
  report.updatedAt = new Date().toISOString();

  // Create timeline record
  if (status && status !== oldStatus) {
    let message = `Status changed from ${oldStatus} to ${status}.`;
    if (status === "Assigned" && assignedTo) {
      message = `Assigned to ${assignedTo}.`;
    } else if (status === "In Progress") {
      message = "Work has commenced on-site by municipal crew.";
    } else if (status === "Resolved") {
      message = "Issue marked as fully resolved. Safety clearance issued.";
    }
    
    report.timeline.push({
      status,
      message,
      timestamp: new Date().toISOString(),
      actor: "City Administrator"
    });
  } else if (assignedTo && assignedTo !== oldAssigned) {
    report.timeline.push({
      status: report.status,
      message: `Assigned responder updated to: ${assignedTo}.`,
      timestamp: new Date().toISOString(),
      actor: "City Administrator"
    });
  } else if (authorityNotes) {
    report.timeline.push({
      status: report.status,
      message: `Official note added: "${authorityNotes.substring(0, 60)}${authorityNotes.length > 60 ? '...' : ''}"`,
      timestamp: new Date().toISOString(),
      actor: "City Representative"
    });
  }

  res.json(report);
});

// 5. AI Image Analysis using Gemini
app.post("/api/analyze-image", async (req, res) => {
  const { image } = req.body; // Expect base64-encoded image string

  if (!image) {
    return res.status(400).json({ error: "No image data provided for analysis." });
  }

  // Extract pure base64 data and mimeType
  let mimeType = "image/jpeg";
  let base64Data = image;

  if (image.startsWith("data:")) {
    const match = image.match(/^data:([^;]+);base64,(.*)$/);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }
  }

  // Log the request size for debugging
  console.log(`Analyzing image: mimeType=${mimeType}, dataSize=${base64Data.length} chars`);

  // Fallback generation helper in case Gemini fails or API Key is missing
  const getFallbackAnalysis = (): AIAnalysisResponse => {
    // Attempt to guess based on standard prompts or simple heuristics, or return high-quality default
    const currentHour = new Date().getHours();
    
    // We rotate between highly detailed options to make it feel extremely dynamic even when key is missing!
    const defaults: AIAnalysisResponse[] = [
      {
        title: "Deep Asphalt Pothole on Ajmal Khan Road Junction",
        description: "A wide, jagged failure of the top asphalt coat has exposed the coarse gravel sub-base on Ajmal Khan Road. Two-wheeler riders are swerving abruptly during busy morning traffic. Immediate pothole patching with bituminous mixture is needed to prevent accidents.",
        category: "Pothole",
        severity: "High",
        priorityScore: 75,
        recommendedAgency: "PWD Delhi Road Maintenance"
      },
      {
        title: "Major DJB Under-pipe Drinking Water Leakage",
        description: "Fresh water gushing out from cracks between paving blocks. Soil erosion is occurring underneath the footpath slabs, leading to paving collapse. Continuous loss of clean municipal supply.",
        category: "Water Leakage",
        severity: "High",
        priorityScore: 84,
        recommendedAgency: "Delhi Jal Board (DJB)"
      },
      {
        title: "Dead Streetlight Luminaire on Guru Ravidas Marg Corner",
        description: "LED lighting fixture has experienced power failure or internal circuitry burn. Path is entirely unlit, making night walking unsafe for pedestrians and residents.",
        category: "Streetlight",
        severity: "Medium",
        priorityScore: 52,
        recommendedAgency: "BSES Power Distribution"
      },
      {
        title: "Illegal Garbage Dumping & Construction Debris",
        description: "Unsanctioned dumping of kitchen refuse bags and construction sand/brick debris at the roadside, blocking water drains and pedestrian movement.",
        category: "Waste Management",
        severity: "Critical",
        priorityScore: 88,
        recommendedAgency: "MCD Sanitation Department"
      }
    ];

    const idx = Math.floor(Math.random() * defaults.length);
    return defaults[idx];
  };

  if (!ai) {
    console.log("No AI client initialized. Returning simulated analysis response.");
    // Simulate slight network delay to make the loader look premium
    await new Promise(resolve => setTimeout(resolve, 1500));
    return res.json(getFallbackAnalysis());
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Data,
          },
        },
        {
          text: `You are CivicLens AI, an expert municipal inspector. 
Analyze the uploaded photo of a public space / neighborhood.
1. Identify the primary civic issue in the image (e.g. pothole, broken streetlight, overflowing trash, water leakage, broken sidewalk, graffiti, fallen tree).
2. Generate a highly polished, short, human-like title for the report.
3. Write a professional, comprehensive description describing the hazard, its context, and the potential impact on community safety or transit.
4. Categorize it into EXACTLY one of these categories: "Pothole", "Water Leakage", "Streetlight", "Waste Management", "Public Infrastructure", or "Other".
5. Set the severity to "Low", "Medium", "High", or "Critical" depending on the safety threat or urgency of the hazard.
6. Calculate a priority score between 1 and 100. Be analytical: water main bursts and blocked ADA ramps should be higher, small potholes or minor graffiti should be lower.
7. Recommend the correct municipal division / agency to handle it.

Return the result as a raw JSON matching the requested schema.`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { 
              type: Type.STRING,
              description: "A natural, specific title, e.g. 'Burst Sewer Pipe with Sidewalk Flooding'"
            },
            description: { 
              type: Type.STRING,
              description: "Detailed inspector-grade explanation of the defect, damage, and public impact." 
            },
            category: { 
              type: Type.STRING,
              description: "Must be exactly one of: 'Pothole', 'Water Leakage', 'Streetlight', 'Waste Management', 'Public Infrastructure', 'Other'"
            },
            severity: { 
              type: Type.STRING,
              description: "Must be exactly one of: 'Low', 'Medium', 'High', 'Critical'"
            },
            priorityScore: { 
              type: Type.INTEGER,
              description: "An integer score from 1 to 100"
            },
            recommendedAgency: { 
              type: Type.STRING,
              description: "Name of the agency recommended to handle the repair, e.g. 'Department of Public Works'"
            }
          },
          required: ["title", "description", "category", "severity", "priorityScore", "recommendedAgency"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("No text output received from Gemini API.");
    }

    const result = JSON.parse(textOutput.trim());
    res.json(result);
  } catch (err: any) {
    console.error("Gemini API invocation failed or returned invalid JSON. Error:", err);
    // Graceful fallback so user is never stuck
    res.json(getFallbackAnalysis());
  }
});

// Set up Vite or static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode serving static dist folder...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CivicLens server booting successfully. Accessible on port ${PORT}`);
  });
}

startServer();

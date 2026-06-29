export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface TimelineEvent {
  status: 'Reported' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved';
  message: string;
  timestamp: string;
  actor: string;
}

export interface IssueReport {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priorityScore: number;
  location: Location;
  imageUrl?: string;
  status: 'Reported' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved';
  upvotes: number;
  verifiedBy: string[]; // List of user IDs or session IDs who verified this
  assignedTo?: string; // Assigned agency/department
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
  authorityNotes?: string;
}

export interface AIAnalysisResponse {
  title: string;
  description: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  priorityScore: number;
  recommendedAgency: string;
}

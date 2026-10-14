import { createDirectus, graphql, staticToken } from "@directus/sdk";
import type { Schema } from "../types/directus";

export const directus = createDirectus<Schema>(import.meta.env.DIRECTUS_URL)
	.with(staticToken(import.meta.env.DIRECTUS_TOKEN))
	.with(graphql());

const resumeSelection = `
    name
    title
    summary
    target_job_description
    location
    profile_image
    links {
      id
      name
      icon
      link
    }
    work_experience {
      resume_work_experience_id {
        id
        company
        title
        description
        job_description
        location
        start_date
        end_date
        website
        tech_used {
          skills_id {
            id
            name
          }
        }
        responsibilities {
          id
          description
        }
      }
    }
    projects(sort: ["-resume_projects_id.date"]) {
      resume_projects_id {
        id
        title
        date
        website
        image
        features {
          id
          resume_project_features_id {
            description
          }
        }
      }
    }
    skills {
      resume_skills_id {
        id
        category
        skills {
          name
        }
      }
    }
    education {
      resume_education_id {
        id
        degree
        institution
        location
        start_date
        end_date
        score
        focus
      }
    }
    certificates {
      resume_certificates_id {
        id
        title
        organization
        date
        link
      }
    }
    awards {
      resume_awards_id {
        id
        title
        organization
        description
        link
        date
      }
    }
`;


export const getResumeByPurposeQuery = `
query GetResumeByPurpose($purpose: String!) {
  resumes(filter: { purpose: { _eq: $purpose } }, limit: 1) {
    id
    purpose${resumeSelection}  }
}
`;


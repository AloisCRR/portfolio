import type { Resume } from "../types/directus";
import { directus, getResumeByPurposeQuery } from "./graphql";

export const RESUME_PURPOSE = "resume-en-latest";
export const PORTFOLIO_PURPOSE = "portfolio-latest";

export async function fetchResumeByPurpose(purpose: string): Promise<Resume | null> {
	const result = await directus.query<{ resumes: Resume[] }>(getResumeByPurposeQuery, {
		purpose,
	});
	if (result && result.resumes && result.resumes.length > 0) {
		return result.resumes[0];
	}
	return null;
}

export async function getResumeByPurpose(purpose: string): Promise<Resume | null> {
	try {
		return await fetchResumeByPurpose(purpose);
	} catch (error) {
		console.error("Error fetching resume by purpose:", error);
		return null;
	}
}

export interface JSONResumeProfile {
	network: string;
	url: string;
}

export interface JSONResumeBasics {
	name: string;
	label: string;
	summary: string;
	location: string;
	profiles: JSONResumeProfile[];
}

export interface JSONResumeWork {
	name: string;
	url: string;
	position: string;
	location: string;
	startDate: string;
	endDate: string | null;
	summary: string;
	jobDescription: string | null;
	highlights: string[];
}

export interface JSONResumeEducation {
	institution: string;
	location: string;
	area: string;
	studyType: string;
	endDate: string;
}

export interface JSONResumeSkill {
	name: string;
	keywords: string[];
}

export interface JSONResume {
	targetJobDescription: string | null;
	basics: JSONResumeBasics;
	work: JSONResumeWork[];
	education: JSONResumeEducation[];
	skills: JSONResumeSkill[];
}

export function toJSONResume(resume: Resume): JSONResume {
	return {
		targetJobDescription: resume.target_job_description ?? null,
		basics: {
			name: resume.name,
			label: resume.title,
			summary: resume.summary,
			location: resume.location,
			profiles: resume.links.map(({ name, link }) => ({ network: name, url: link })),
		},
	work: resume.work_experience.map(({ resume_work_experience_id: work }) => ({
		name: work.company,
		url: work.website ?? "",
		position: work.title,
		location: work.location,
		startDate: work.start_date,
		endDate: work.end_date,
		summary: work.description,
		jobDescription: work.job_description ?? null,
		highlights: work.responsibilities.map(({ description }) => description),
	})),
		education: resume.education.map(({ resume_education_id: education }) => ({
			institution: education.institution,
			location: education.location,
			area: education.focus,
			studyType: education.degree,
			endDate: education.end_date,
		})),
		skills: resume.skills.map(({ resume_skills_id: category }) => ({
			name: category.category,
			keywords: category.skills.map(({ name }) => name),
		})),
	};
}

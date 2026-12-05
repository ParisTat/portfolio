import React from 'react';
import { Project } from '../types';
import ExternalLinkIcon from './icons/ExternalLinkIcon';
import GitHubIcon from './icons/GitHubIcon';
import { useGitHubRelease } from '../hooks/useGitHubRelease';
import { parseGithubRepoUrl } from '../utils/githubUrl';
import { caseStudyPath } from '../config/caseStudies';

interface ProjectCardProps {
  project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const { title, description, imageUrl, tags, liveUrl, sourceUrl, apkUrl, caseStudySlug } = project;

  // Use the GitHub release hook to get the latest release data
  const { release, loading, error } = useGitHubRelease(apkUrl || '');

  // Function to get APK download URL from GitHub release
  const getApkDownloadUrl = () => {
    const repoRef = apkUrl ? parseGithubRepoUrl(apkUrl) : null;
    if (repoRef) {
      // If we have release data, find the APK file
      if (release && release.assets) {
        const apkAsset = release.assets.find(
          (asset) =>
            asset.name.toLowerCase().includes('.apk') ||
            asset.name.toLowerCase().includes('app-debug'),
        );
        if (apkAsset) {
          return apkAsset.browser_download_url;
        }
      }

      // Fallback to direct download URL
      const { owner, repo } = repoRef;
      return `https://github.com/${owner}/${repo}/releases/latest/download/app-debug.apk`;
    }
    return apkUrl;
  };

  return (
    <div className="bg-slate-800/50 rounded-lg overflow-hidden group transition-all duration-300 hover:shadow-2xl hover:shadow-sky-500/10 hover:-translate-y-2 border border-slate-700/50 backdrop-blur-xs">
      <div className="relative overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          width={800}
          height={256}
          loading="lazy"
          decoding="async"
          className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors duration-300"></div>
      </div>
      <div className="p-6">
        <h3 className="text-2xl font-bold text-white mb-2">{title}</h3>
        <p className="text-slate-400 mb-4">{description}</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag) => (
            <span
              key={tag}
              className="bg-sky-900/50 text-sky-300 text-xs font-semibold px-3 py-1 rounded-full font-mono"
            >
              {tag}
            </span>
          ))}
        </div>
        {caseStudySlug && (
          <a
            href={caseStudyPath(caseStudySlug)}
            className="inline-flex items-center gap-2 mb-4 text-sky-300 font-semibold underline underline-offset-4 hover:text-sky-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded-xs"
          >
            Read the case study
            <span className="sr-only"> for {title}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        )}
        <div className="flex items-center space-x-4">
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-white font-semibold hover:text-sky-400 transition-colors"
            >
              <ExternalLinkIcon />
              Live Website
            </a>
          )}
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-white font-semibold hover:text-sky-400 transition-colors"
            >
              <GitHubIcon />
              Source Code
            </a>
          )}
          {apkUrl && (
            <a
              href={getApkDownloadUrl()}
              download
              className={`inline-flex items-center gap-2 text-white font-semibold hover:text-sky-400 transition-colors ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title={error ? `Error loading APK: ${error}` : ''}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={loading ? 'animate-spin' : ''}
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7,10 12,15 17,10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {loading ? 'Loading...' : 'Download APK'}
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;

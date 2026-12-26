import React from 'react';
import portrait from '../assets/images/Ghibli studio style portrait.jpeg';
// Vite bundles the PDF and returns its URL with the deploy base (/portfolio/).
import cvUrl from '../assets/documents/cv.pdf?url';
import { cvConfig } from '../config/cvConfig';

const ctaLayout = 'text-center whitespace-nowrap';

const Hero: React.FC = () => {
  return (
    <section
      id="hero"
      className="container mx-auto px-6 py-24 md:py-32 flex flex-col md:flex-row items-center justify-between gap-12"
    >
      <div className="md:w-3/5 text-center md:text-left">
        <h1 className="text-5xl md:text-7xl font-black text-white leading-tight md:leading-none mb-4">
          Full-Stack Engineer <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-teal-400 inline-block">
            Database to UI
          </span>
        </h1>
        <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto md:mx-0">
          I design, build and ship web applications end to end: React and TypeScript front ends,
          Python FastAPI and Firebase back ends, SQL and SQLite data, with authentication, security
          rules, GitHub Actions CI/CD and Playwright tests.
        </p>
        {/* Phones: full-width stack. From sm up: one row, each label on a single line. */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 max-w-xs mx-auto sm:max-w-none sm:mx-0 justify-center md:justify-start">
          <a
            href="#projects"
            className={`${ctaLayout} bg-sky-500 text-white font-bold py-3 px-8 rounded-full hover:bg-sky-600 transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-sky-500/40 shadow-sky-500/20 transform hover:-translate-y-1`}
          >
            View My Work
          </a>
          <a
            href="#contact"
            className={`${ctaLayout} bg-slate-700 text-white font-bold py-3 px-8 rounded-full hover:bg-slate-600 transition-all duration-300 transform hover:-translate-y-1`}
          >
            Get In Touch
          </a>
          <a
            href={cvUrl}
            download={cvConfig.downloadName}
            className={`${ctaLayout} ${cvConfig.buttonClass}`}
          >
            {cvConfig.buttonText}
          </a>
        </div>
      </div>
      <div className="md:w-2/5 flex justify-center">
        <div className="relative group">
          <div className="absolute -inset-1.5 bg-gradient-to-r from-sky-500 to-teal-400 opacity-75 blur-sm group-hover:opacity-100 transition duration-500 group-hover:duration-200 motion-safe:animate-pulse hexagon"></div>
          <div className="relative w-64 h-64 md:w-80 md:h-80 overflow-hidden shadow-2xl shadow-sky-500/20 bg-slate-900 hexagon">
            <img
              src={portrait}
              alt="Portrait of Tataridis Paris-Rafail"
              width={1184}
              height={864}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;

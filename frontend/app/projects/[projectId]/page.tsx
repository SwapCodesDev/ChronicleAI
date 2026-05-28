"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Layers, 
  Video, 
  FileText, 
  Copy, 
  Check, 
  Sparkles, 
  Clock, 
  Loader2, 
  AlertTriangle,
  Play,
  Volume2,
  Tv,
  Image as ImageIcon
} from "lucide-react";

interface StoryboardScene {
  id: string;
  scene_number: number;
  description: string;
  visual_cue: string;
  character_actions: string;
  image_prompt: string;
}

interface VideoTimelineItem {
  id: string;
  timestamp_start: number;
  timestamp_end: number;
  voiceover_text: string;
  visual_description: string;
  image_prompt: string;
}

interface Project {
  id: string;
  title: string;
  originalText: string;
  status: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  scenes?: StoryboardScene[];
  timelineItems?: VideoTimelineItem[];
}

export default function ProjectDetail() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;
  
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"text" | "storyboard" | "prompts" | "timeline">("storyboard");
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);

  const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/projects/${projectId}`;

  const fetchProjectDetails = async () => {
    try {
      const response = await fetch(API_URL);
      if (response.ok) {
        const data = await response.json();
        // Map backend snake_case keys to standard frontend camelCase model
        const mapped: Project = {
          id: data.id,
          title: data.title,
          originalText: data.original_text,
          status: data.status,
          errorMessage: data.error_message,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
          scenes: data.scenes || [],
          timelineItems: data.timeline_items || []
        };
        setProject(mapped);
      } else if (response.status === 404) {
        router.push("/");
      }
    } catch (error) {
      console.error("Failed to fetch project detail:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [projectId]);

  // Dynamic automatic polling when PENDING or PROCESSING
  useEffect(() => {
    if (!project) return;
    if (project.status === "PENDING" || project.status === "PROCESSING") {
      const interval = setInterval(fetchProjectDetails, 3000);
      return () => clearInterval(interval);
    }
  }, [project?.status]);

  // Helper function to copy prompts to clipboard
  const handleCopyPrompt = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTextId(id);
    setTimeout(() => {
      setCopiedTextId(null);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-40 gap-4">
        <Loader2 className="h-10 w-10 text-cyan-400 animate-spin" />
        <p className="text-gray-400 text-sm font-medium">Opening Chronicle workspace...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-40 gap-4">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <p className="text-gray-300 font-bold">Project workspace could not be opened.</p>
        <Link href="/" className="text-cyan-400 hover:underline text-sm">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const totalDuration = project.timelineItems && project.timelineItems.length > 0 
    ? Math.max(...project.timelineItems.map(item => item.timestamp_end)) 
    : 0;

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Back Button */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6 group cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
        <span>Back to Dashboard</span>
      </Link>

      {/* Project Workspace Header */}
      <header className="glass-panel rounded-2xl p-6 md:p-8 border-white/5 mb-10 shadow-lg relative overflow-hidden">
        {/* Glow decorative blur element */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-gradient-to-bl from-cyan-500/10 to-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                {project.title}
              </h1>
              
              {/* Dynamic Status Label */}
              {project.status === "PENDING" && (
                <span className="px-3 py-1 text-xs font-semibold bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20 pulse-glow-element">
                  PENDING
                </span>
              )}
              {project.status === "PROCESSING" && (
                <span className="px-3 py-1 text-xs font-semibold bg-cyan-500/10 text-cyan-400 rounded-full border border-cyan-500/20 flex items-center gap-1.5 pulse-glow-element">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  ORCHESTRATING PIPELINE...
                </span>
              )}
              {project.status === "COMPLETED" && (
                <span className="px-3 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                  COMPLETED
                </span>
              )}
              {project.status === "FAILED" && (
                <span className="px-3 py-1 text-xs font-semibold bg-red-500/10 text-red-400 rounded-full border border-red-500/20 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  FAILED
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 font-mono">
              Job ID: {project.id} &bull; Created: {new Date(project.createdAt).toLocaleString()}
            </p>
          </div>

          {/* Quick Metrics (Only visible if completed) */}
          {project.status === "COMPLETED" && (
            <div className="flex items-center gap-6 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
              <div className="text-center md:text-left">
                <span className="block text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Scenes</span>
                <span className="text-xl font-black text-white">{project.scenes?.length || 0}</span>
              </div>
              <div className="text-center md:text-left">
                <span className="block text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Est. Duration</span>
                <span className="text-xl font-black text-cyan-400">{totalDuration.toFixed(1)}s</span>
              </div>
            </div>
          )}
        </div>

        {/* Global Pipeline error display */}
        {project.status === "FAILED" && project.errorMessage && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Pipeline Processing Error</p>
              <p className="font-mono text-xs opacity-90">{project.errorMessage}</p>
            </div>
          </div>
        )}

        {/* Ingress status progress block */}
        {(project.status === "PENDING" || project.status === "PROCESSING") && (
          <div className="mt-6 p-5 bg-white/5 border border-white/5 rounded-xl">
            <div className="flex items-center justify-between mb-2 text-xs">
              <span className="text-gray-400 font-medium">Gemini multi-modal task ingestion in progress...</span>
              <span className="text-cyan-400 font-mono">Status: {project.status}</span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden relative">
              <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-cyan-500 to-purple-500 animate-pulse rounded-full" style={{ width: "65%" }}></div>
            </div>
            <p className="text-[11px] text-gray-500 mt-2">
              Gemini is breaking down your long-form text, generating scene prompts, visual framing descriptions, and timing video-timeline items. This usually takes around 10-20 seconds.
            </p>
          </div>
        )}
      </header>

      {/* Tabs Layout */}
      {project.status === "COMPLETED" && (
        <div className="flex flex-col gap-8">
          {/* Tab buttons */}
          <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl border border-white/5 max-w-lg self-center md:self-start">
            <button
              onClick={() => setActiveTab("storyboard")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "storyboard" 
                  ? "bg-gradient-to-r from-cyan-500 to-cyan-600 text-white shadow-md shadow-cyan-500/20" 
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Layers className="h-4 w-4" />
              Storyboard
            </button>
            
            <button
              onClick={() => setActiveTab("timeline")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "timeline" 
                  ? "bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-md shadow-purple-500/20" 
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Video className="h-4 w-4" />
              Timeline
            </button>

            <button
              onClick={() => setActiveTab("prompts")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "prompts" 
                  ? "bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-md shadow-teal-500/20" 
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              Image Prompts
            </button>

            <button
              onClick={() => setActiveTab("text")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === "text" 
                  ? "bg-white/10 text-white" 
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <FileText className="h-4 w-4" />
              Input Text
            </button>
          </div>

          {/* Tab Contents */}
          <div className="min-h-[400px]">
            {/* T1: Original Text */}
            {activeTab === "text" && (
              <div className="glass-panel rounded-2xl p-6 md:p-8 border-white/5 shadow-md">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-gray-400" />
                  Original Input Text Content
                </h3>
                <div className="bg-black/40 border border-white/5 rounded-xl p-6 max-h-[600px] overflow-y-auto">
                  <p className="text-gray-300 text-sm md:text-base leading-relaxed whitespace-pre-line font-sans">
                    {project.originalText}
                  </p>
                </div>
              </div>
            )}

            {/* T2: Storyboard Card Grid */}
            {activeTab === "storyboard" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Layers className="h-5 w-5 text-cyan-400" />
                    Serialized Storyboard Scenes ({project.scenes?.length || 0})
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {project.scenes?.map((scene) => (
                    <div 
                      key={scene.id} 
                      className="glass-panel rounded-2xl p-6 border-white/5 hover:border-cyan-500/20 transition-all flex flex-col shadow-md relative group duration-200"
                    >
                      {/* Scene Number & Composition Tag */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="px-3 py-1 text-xs font-black bg-gradient-to-r from-cyan-500/10 to-purple-500/10 text-cyan-300 rounded-lg border border-cyan-500/20">
                          SCENE {String(scene.scene_number).padStart(2, "0")}
                        </span>
                        
                        {scene.visual_cue && (
                          <span className="px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-white/5 border border-white/10 text-purple-300 rounded-full">
                            {scene.visual_cue}
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <div className="space-y-4 flex-1">
                        <div>
                          <span className="block text-[11px] uppercase font-bold text-gray-500 tracking-wider mb-1">
                            Action Description
                          </span>
                          <p className="text-gray-200 text-sm leading-relaxed">
                            {scene.description}
                          </p>
                        </div>

                        {/* Character specific Actions */}
                        {scene.character_actions && (
                          <div className="p-3.5 bg-black/25 rounded-xl border border-white/5">
                            <span className="block text-[10px] uppercase font-bold text-purple-400 tracking-wider mb-1.5 flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              Character & Set Actions
                            </span>
                            <p className="text-gray-300 text-xs leading-relaxed italic">
                              {scene.character_actions}
                            </p>
                          </div>
                        )}

                        {/* Detailed Image prompt copy block */}
                        <div>
                          <span className="block text-[11px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                            Art Ingestion Prompt
                          </span>
                          <div className="relative bg-black/50 border border-white/5 rounded-xl p-4 pr-12 font-mono text-xs text-gray-400 leading-relaxed max-h-32 overflow-y-auto">
                            {scene.image_prompt}
                            <button
                              onClick={() => handleCopyPrompt(scene.image_prompt, scene.id)}
                              className="absolute top-3.5 right-3.5 p-2 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 text-gray-300 transition-colors cursor-pointer shrink-0"
                              title="Copy prompt"
                            >
                              {copiedTextId === scene.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400 animate-in zoom-in" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* T3: Condensed Prompts List */}
            {activeTab === "prompts" && (
              <div className="glass-panel rounded-2xl p-6 md:p-8 border-white/5 shadow-md">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-teal-400" />
                    Art Generator Batch prompts
                  </h3>
                  <p className="text-xs text-gray-400">
                    Use these structured image prompts with AI image generators (e.g. Midjourney, Stable Diffusion, DALL-E) to generate matching assets for your storyboard.
                  </p>
                </div>

                <div className="space-y-6">
                  {project.scenes?.map((scene) => (
                    <div 
                      key={`condensed-${scene.id}`}
                      className="p-5 bg-black/30 border border-white/5 rounded-xl flex flex-col md:flex-row items-start gap-4 hover:border-teal-500/10 transition-colors"
                    >
                      <div className="flex md:flex-col items-center justify-between w-full md:w-auto shrink-0 gap-2 border-b md:border-b-0 md:border-r border-white/5 pb-3 md:pb-0 md:pr-4">
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-teal-500/10 text-teal-300 rounded border border-teal-500/25">
                          Prompt #{scene.scene_number}
                        </span>
                        <span className="text-[10px] text-gray-500 font-mono">
                          {scene.visual_cue}
                        </span>
                      </div>
                      
                      <div className="flex-1 w-full relative group">
                        <p className="text-gray-300 text-xs font-mono pr-12 leading-relaxed">
                          {scene.image_prompt}
                        </p>
                        <button
                          onClick={() => handleCopyPrompt(scene.image_prompt, `condensed-${scene.id}`)}
                          className="absolute right-0 top-0 p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-gray-300 cursor-pointer transition-colors"
                          title="Copy prompt"
                        >
                          {copiedTextId === `condensed-${scene.id}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400 animate-in zoom-in" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* T4: Structured Video Timeline */}
            {activeTab === "timeline" && (
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Video className="h-5 w-5 text-purple-400" />
                    Structured Video & Script Timeline
                  </h3>
                  <div className="px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300 font-mono">
                    Total Timeline: {totalDuration.toFixed(1)}s
                  </div>
                </div>

                <div className="relative border-l border-white/10 pl-6 ml-4 space-y-12">
                  {project.timelineItems?.map((item, index) => (
                    <div key={item.id} className="relative group">
                      {/* Interactive timing slot circle indicator */}
                      <span className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-purple-500 border-4 border-gray-950 shadow-md group-hover:scale-125 transition-transform duration-200"></span>

                      <div className="glass-panel rounded-2xl p-6 border-white/5 hover:border-purple-500/20 transition-all flex flex-col md:flex-row gap-6 shadow-md">
                        
                        {/* Time Slots & Metadata info */}
                        <div className="w-full md:w-44 shrink-0 flex flex-col gap-3">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 text-xs font-black bg-purple-500/15 text-purple-300 rounded-lg border border-purple-500/20 font-mono">
                              {item.timestamp_start.toFixed(1)}s - {item.timestamp_end.toFixed(1)}s
                            </span>
                          </div>
                          
                          <div className="flex flex-col text-[11px] text-gray-500 gap-1">
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="h-3 w-3" />
                              Duration: {(item.timestamp_end - item.timestamp_start).toFixed(1)}s
                            </span>
                            <span className="flex items-center gap-1">
                              <Tv className="h-3 w-3" />
                              Segment #{index + 1}
                            </span>
                          </div>
                        </div>

                        {/* Voiceover Script & Visuals */}
                        <div className="flex-1 space-y-4">
                          {/* Voiceover bubble */}
                          <div className="p-4 bg-purple-500/5 border border-purple-500/10 rounded-2xl relative">
                            <span className="absolute -top-2 left-4 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-purple-900/60 text-purple-200 rounded border border-purple-500/35 flex items-center gap-1">
                              <Volume2 className="h-2.5 w-2.5 animate-pulse" />
                              Voiceover Narration Script
                            </span>
                            <p className="text-gray-200 text-sm leading-relaxed font-sans pt-2">
                              "{item.voiceover_text}"
                            </p>
                          </div>

                          {/* Visual segment description */}
                          <div>
                            <span className="block text-[11px] uppercase font-bold text-gray-500 tracking-wider mb-1">
                              Screen Visual Actions
                            </span>
                            <p className="text-gray-300 text-xs md:text-sm">
                              {item.visual_description}
                            </p>
                          </div>

                          {/* Segment Art Ingest Prompt */}
                          {item.image_prompt && (
                            <div>
                              <span className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1.5">
                                Associated Art Prompt
                              </span>
                              <div className="relative bg-black/40 border border-white/5 rounded-xl p-3 pr-12 font-mono text-[11px] text-gray-400">
                                {item.image_prompt}
                                <button
                                  onClick={() => handleCopyPrompt(item.image_prompt, `timeline-${item.id}`)}
                                  className="absolute top-2.5 right-2.5 p-1.5 bg-white/5 hover:bg-white/10 rounded-md border border-white/10 text-gray-300 cursor-pointer"
                                  title="Copy prompt"
                                >
                                  {copiedTextId === `timeline-${item.id}` ? (
                                    <Check className="h-3 w-3 text-emerald-400 animate-in zoom-in" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Sparkles, 
  Plus, 
  BookOpen, 
  Clock, 
  Trash2, 
  Layers, 
  Video, 
  ArrowRight,
  Loader2,
  X,
  FileText,
  AlertTriangle,
  Play
} from "lucide-react";

interface Project {
  id: string;
  title: string;
  originalText: string;
  status: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  
  // Form states
  const [title, setTitle] = useState<string>("");
  const [text, setText] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");

  const API_BASE = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/projects`;

  // Fetch projects list
  const fetchProjects = async () => {
    try {
      const response = await fetch(API_BASE);
      if (response.ok) {
        const data = await response.json();
        // Backend returns snake_case columns which map to JSON. Let's adapt it.
        const mapped = data.map((p: any) => ({
          id: p.id,
          title: p.title,
          originalText: p.original_text,
          status: p.status,
          errorMessage: p.error_message,
          createdAt: p.created_at,
          updatedAt: p.updated_at
        }));
        setProjects(mapped);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    // Poll project list every 5 seconds to update processing statuses
    const interval = setInterval(fetchProjects, 5000);
    return () => clearInterval(interval);
  }, []);

  // Handle Project ingestion
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) {
      setFormError("Title and content text are required.");
      return;
    }

    setSubmitting(true);
    setFormError("");

    try {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: title,
          original_text: text
        })
      });

      if (!response.ok) {
        throw new Error("Failed to create project");
      }

      // Reset form and close modal
      setTitle("");
      setText("");
      setModalOpen(false);
      fetchProjects();
    } catch (error: any) {
      setFormError(error.message || "An error occurred while creating project");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Project
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        fetchProjects();
      }
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  // Load a quick light-novel sample text for fast evaluation
  const loadSampleText = () => {
    setTitle("The Whispering Woods - Chapter 1");
    setText(`Deep within the Echoing Forest, the air grew heavy and mist coiled like sleeping dragons. Kael stepped carefully over gnarled roots, holding his brass lantern high. The flame flickered wildly as a cold breeze swept through the canopy.
"Is anyone out there?" Kael whispered, his voice trembling in the silence.
Suddenly, a bright glowing orb materialized beneath the ancient oak tree. It floated gently, humming with strange magical energy, casting soft indigo light across the silver moss.
From the shadow behind the tree, a mysterious traveler stepped into the light, wearing a hooded cloak spun from starlight. She looked at Kael with glowing violet eyes, a faint, knowing smile playing on her lips.
"You should not have come here, lantern-bearer," she spoke, her voice echoing like silver bells.`);
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Header */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-8 border-b border-white/5 mb-12">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-500 text-white font-bold flex items-center justify-center shadow-lg cyan-purple-glow">
              <Sparkles className="h-5 w-5" />
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-purple-400 bg-clip-text text-transparent">
              ChronicleAI
            </h1>
          </div>
          <p className="text-gray-400 text-sm md:text-base max-w-2xl">
            Ingest long-form scripts, stories, or articles and orchestrate background tasks using Gemini API to compile high-fidelity storyboard scripts and serialized video timelines automatically.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium hover:from-cyan-400 hover:to-purple-400 transition-all transform hover:scale-[1.02] shadow-lg cyan-purple-glow cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>New Ingestion Job</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="h-10 w-10 text-cyan-400 animate-spin" />
            <p className="text-gray-400 text-sm font-medium">Retrieving active pipelines...</p>
          </div>
        ) : projects.length === 0 ? (
          /* Empty State Dashboard */
          <div className="glass-panel rounded-3xl p-10 md:p-16 text-center max-w-3xl mx-auto border-white/5 cyan-purple-glow">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/10 to-purple-500/10 flex items-center justify-center mb-6 border border-white/10">
              <BookOpen className="h-8 w-8 text-cyan-400" />
            </div>
            <h2 className="text-2xl font-bold mb-3 text-white">No active content pipelines</h2>
            <p className="text-gray-400 text-sm md:text-base mb-8 max-w-md mx-auto">
              Get started by uploading or pasting a light novel chapter, a draft script, or a blog post to orchestrate your visual storyboard pipeline.
            </p>
            <button
              onClick={() => {
                setModalOpen(true);
                loadSampleText();
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-200 transition-all font-medium text-sm cursor-pointer"
            >
              <Play className="h-4 w-4 text-purple-400" />
              <span>Orchestrate with Sample Text</span>
            </button>
          </div>
        ) : (
          /* Projects Feed Grid */
          <div>
            <h3 className="text-lg font-semibold text-gray-300 mb-6 flex items-center gap-2">
              <Layers className="h-5 w-5 text-purple-400" />
              Active Content Pipelines ({projects.length})
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <Link
                  href={`/projects/${project.id}`}
                  key={project.id}
                  className="group relative block glass-panel rounded-2xl p-6 transition-all hover:translate-y-[-2px] border-white/5 cursor-pointer duration-200 shadow-md hover:shadow-cyan-500/5 hover:border-cyan-500/30"
                >
                  {/* Status Badges */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] text-gray-500 font-mono flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(project.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </span>
                    
                    {/* Status Badge Custom Styling */}
                    {project.status === "PENDING" && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20">
                        PENDING
                      </span>
                    )}
                    {project.status === "PROCESSING" && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 rounded-full border border-cyan-500/20 flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        PROCESSING
                      </span>
                    )}
                    {project.status === "COMPLETED" && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                        COMPLETED
                      </span>
                    )}
                    {project.status === "FAILED" && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-red-500/10 text-red-400 rounded-full border border-red-500/20 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        FAILED
                      </span>
                    )}
                  </div>

                  {/* Title & Preview */}
                  <h4 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors mb-2 line-clamp-1">
                    {project.title}
                  </h4>
                  <p className="text-gray-400 text-xs line-clamp-3 mb-6">
                    {project.originalText}
                  </p>

                  {/* Footer Indicators */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <div className="flex items-center gap-4 text-gray-500">
                      <span className="flex items-center gap-1 text-[11px]">
                        <Layers className="h-3.5 w-3.5" />
                        Storyboard
                      </span>
                      <span className="flex items-center gap-1 text-[11px]">
                        <Video className="h-3.5 w-3.5" />
                        Timeline
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleDelete(project.id, e)}
                        className="p-2 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                        title="Delete pipeline"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <span className="p-2 text-cyan-400 group-hover:translate-x-1 transition-transform">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Glowing Ingestion Ingest Modal Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md transition-opacity">
          <div className="relative w-full max-w-2xl bg-gray-950 border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl cyan-purple-glow animate-in fade-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Title */}
            <div className="flex items-center gap-2 mb-6">
              <Sparkles className="h-5 w-5 text-cyan-400" />
              <h3 className="text-xl font-bold text-white">Create Multi-Modal Ingestion Job</h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Title Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Project Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Whispering Woods - Chapter 1"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                  required
                />
              </div>

              {/* Long-Form Text Field */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Long-Form Text Contents
                  </label>
                  <button
                    type="button"
                    onClick={loadSampleText}
                    className="text-xs text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="h-3 w-3" />
                    Load Sample Script
                  </button>
                </div>
                <textarea
                  rows={8}
                  placeholder="Paste your novel chapter, video script, or blog post here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-cyan-500 transition-colors resize-none"
                  required
                />
              </div>

              {/* Submit / Cancel Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-gray-400 transition-colors text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium hover:from-cyan-400 hover:to-purple-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-md cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Orchestrating...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Orchestrate Pipeline</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

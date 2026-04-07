// Chapter 6 — Building Real Tools
// File system tools: read, write, list — all sandboxed to ./agent-workspace
// Used by the research agent in this chapter and reused by later chapters.

import { readFile, writeFile, readdir, stat, mkdir } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";

// Safety: restrict all operations to a sandbox directory
const SANDBOX_DIR = resolve("./agent-workspace");

function safePath(requestedPath) {
  const resolved = resolve(SANDBOX_DIR, requestedPath);
  if (!resolved.startsWith(SANDBOX_DIR)) {
    throw new Error("Access denied: path is outside the workspace directory");
  }
  return resolved;
}

export const readFileTool = {
  type: "function",
  function: {
    name: "read_file",
    description:
      "Read the contents of a file. Returns the file text. Only works within the agent workspace directory.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative path to the file within the workspace, e.g. 'notes/research.txt'",
        },
      },
      required: ["path"],
    },
  },
};

export const writeFileTool = {
  type: "function",
  function: {
    name: "write_file",
    description:
      "Write content to a file. Creates the file if it does not exist. Overwrites if it does. Only works within the agent workspace directory.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Relative path for the file within the workspace",
        },
        content: {
          type: "string",
          description: "The text content to write to the file",
        },
      },
      required: ["path", "content"],
    },
  },
};

export const listDirectoryTool = {
  type: "function",
  function: {
    name: "list_directory",
    description:
      "List files and subdirectories in a directory. Returns names, types (file/directory), and sizes. Only works within the agent workspace directory.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description:
            "Relative path to the directory within the workspace. Use '.' for the root workspace.",
          default: ".",
        },
      },
      required: [],
    },
  },
};

export async function handleReadFile({ path }) {
  const fullPath = safePath(path);
  try {
    const content = await readFile(fullPath, "utf-8");
    return { path, content, size: content.length };
  } catch (err) {
    if (err.code === "ENOENT") return { error: `File not found: ${path}` };
    return { error: `Failed to read file: ${err.message}` };
  }
}

export async function handleWriteFile({ path, content }) {
  const fullPath = safePath(path);
  try {
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, content, "utf-8");
    return { path, bytesWritten: Buffer.byteLength(content, "utf-8"), success: true };
  } catch (err) {
    return { error: `Failed to write file: ${err.message}` };
  }
}

export async function handleListDirectory({ path = "." }) {
  const fullPath = safePath(path);
  try {
    const entries = await readdir(fullPath, { withFileTypes: true });
    const items = await Promise.all(
      entries.map(async (entry) => {
        const entryPath = join(fullPath, entry.name);
        const info = { name: entry.name, type: entry.isDirectory() ? "directory" : "file" };
        if (!entry.isDirectory()) {
          try {
            const stats = await stat(entryPath);
            info.size = stats.size;
          } catch {
            info.size = 0;
          }
        }
        return info;
      })
    );
    return { path, entries: items, count: items.length };
  } catch (err) {
    if (err.code === "ENOENT") return { error: `Directory not found: ${path}` };
    return { error: `Failed to list directory: ${err.message}` };
  }
}

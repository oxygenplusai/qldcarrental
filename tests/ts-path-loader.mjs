import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const extensions = [".ts", ".tsx", ".js", ".mjs", ".json"]

function resolveFilePath(candidatePath) {
  if (path.extname(candidatePath) && fs.existsSync(candidatePath)) {
    return candidatePath
  }

  for (const extension of extensions) {
    const filePath = `${candidatePath}${extension}`

    if (fs.existsSync(filePath)) {
      return filePath
    }
  }

  if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isDirectory()) {
    for (const extension of extensions) {
      const indexPath = path.join(candidatePath, `index${extension}`)

      if (fs.existsSync(indexPath)) {
        return indexPath
      }
    }
  }

  return null
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return {
      shortCircuit: true,
      url: "data:text/javascript,export default {}",
    }
  }

  if (specifier === "next/server") {
    return nextResolve("next/server.js", context)
  }

  if (specifier.startsWith("@/")) {
    const resolvedPath = resolveFilePath(path.join(rootDir, specifier.slice(2)))

    if (resolvedPath) {
      return {
        shortCircuit: true,
        url: pathToFileURL(resolvedPath).href,
      }
    }
  }

  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parentPath = fileURLToPath(context.parentURL)
    const resolvedPath = resolveFilePath(path.resolve(path.dirname(parentPath), specifier))

    if (resolvedPath) {
      return {
        shortCircuit: true,
        url: pathToFileURL(resolvedPath).href,
      }
    }
  }

  return nextResolve(specifier, context)
}

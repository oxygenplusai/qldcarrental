import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

function getSafeHref(href?: string) {
  if (!href) {
    return undefined
  }

  const trimmedHref = href.trim()

  if (trimmedHref.startsWith("/")) {
    return trimmedHref
  }

  try {
    const url = new URL(trimmedHref)
    if (["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) {
      return url.toString()
    }
  } catch {
    return undefined
  }

  return undefined
}

function getSafeImageSrc(src?: string) {
  if (!src) {
    return undefined
  }

  const trimmedSrc = src.trim()

  if (trimmedSrc.startsWith("/")) {
    return trimmedSrc
  }

  try {
    const url = new URL(trimmedSrc)
    if (["http:", "https:"].includes(url.protocol)) {
      return url.toString()
    }
  } catch {
    return undefined
  }

  return undefined
}

const markdownComponents: Components = {
  h1({ children }) {
    return <h2 className="pt-4 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">{children}</h2>
  },
  h2({ children }) {
    return <h2 className="pt-4 text-3xl font-black leading-tight text-gray-950 sm:text-4xl">{children}</h2>
  },
  h3({ children }) {
    return <h3 className="pt-3 text-2xl font-black leading-tight text-gray-950 sm:text-3xl">{children}</h3>
  },
  h4({ children }) {
    return <h4 className="pt-2 text-xl font-black leading-tight text-gray-950 sm:text-2xl">{children}</h4>
  },
  p({ children }) {
    return <p>{children}</p>
  },
  a({ href, children }) {
    const safeHref = getSafeHref(href)

    if (!safeHref) {
      return <>{children}</>
    }

    const isExternal = /^https?:\/\//.test(safeHref)

    return (
      <a
        href={safeHref}
        className="font-bold text-car-red underline underline-offset-4 hover:text-car-dark"
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    )
  },
  img({ src, alt }) {
    const safeSrc = getSafeImageSrc(typeof src === "string" ? src : undefined)

    if (!safeSrc) {
      return null
    }

    return (
      <img
        src={safeSrc}
        alt={alt ?? ""}
        loading="lazy"
        className="my-8 h-auto w-full rounded-3xl border border-gray-200 object-cover shadow-sm"
      />
    )
  },
  strong({ children }) {
    return <strong className="font-black text-gray-950">{children}</strong>
  },
  em({ children }) {
    return <em className="italic">{children}</em>
  },
  ul({ children }) {
    return <ul className="list-disc space-y-3 pl-6">{children}</ul>
  },
  ol({ children }) {
    return <ol className="list-decimal space-y-3 pl-6">{children}</ol>
  },
  li({ children }) {
    return <li className="pl-2">{children}</li>
  },
  blockquote({ children }) {
    return (
      <blockquote className="rounded-2xl border-l-4 border-car-red bg-gray-50 px-5 py-4 text-lg font-medium italic text-gray-800">
        {children}
      </blockquote>
    )
  },
  code({ className, children }) {
    const isBlock = Boolean(className)

    if (isBlock) {
      return (
        <code className={`${className ?? ""} block overflow-x-auto whitespace-pre rounded-2xl bg-gray-950 p-5 text-sm leading-7 text-white`}>
          {children}
        </code>
      )
    }

    return <code className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-sm text-gray-950">{children}</code>
  },
  pre({ children }) {
    return <pre className="overflow-x-auto rounded-2xl bg-gray-950">{children}</pre>
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-left text-sm">{children}</table>
      </div>
    )
  },
  thead({ children }) {
    return <thead className="bg-gray-50 text-xs font-black uppercase tracking-[0.16em] text-gray-500">{children}</thead>
  },
  tbody({ children }) {
    return <tbody className="divide-y divide-gray-100 bg-white">{children}</tbody>
  },
  th({ children }) {
    return <th className="px-4 py-3 font-black text-gray-950">{children}</th>
  },
  td({ children }) {
    return <td className="px-4 py-3 align-top text-gray-700">{children}</td>
  },
  hr() {
    return <hr className="border-gray-200" />
  },
}

interface BlogMarkdownContentProps {
  content: string
}

export function BlogMarkdownContent({ content }: BlogMarkdownContentProps) {
  return (
    <div className="mt-10 space-y-6 text-base leading-8 text-gray-700">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  )
}

export interface Post {
  slug: string
  title: string
  summary: string
  ready: boolean
}

export const posts: Post[] = [
  { slug: 'the-map-we-didnt-know-we-were-missing', title: 'The map we didn’t know we were missing', summary: 'How a pile of imports became a code map an assistant can ask questions of.', ready: true },
  { slug: 'exact-imports-in-every-language', title: 'How do you get exact imports in every language?', summary: 'Grammars, path rules and the difference between exact and inferred.', ready: false },
  { slug: 'search-without-a-vector-database', title: 'How do you search code without a vector database?', summary: 'Text search and embeddings, and why each result gives a reason.', ready: false },
  { slug: 'guarding-git-from-an-agent', title: 'How do you guard git from an agent?', summary: 'Which git hooks we use, and which pushes they turn away.', ready: false },
  { slug: 'update-without-killing-your-shells', title: 'How does an app update without killing your shells?', summary: 'A background service that keeps terminals alive through an upgrade.', ready: false },
  { slug: 'what-an-iframe-sandbox-buys', title: 'What does an iframe sandbox actually buy?', summary: 'What a plugin is allowed to do, and what it can’t read.', ready: false },
  { slug: 'a-remote-box-without-credentials', title: 'How can a remote box work without holding a credential?', summary: 'A broker on your machine answers, so the box holds no token.', ready: false },
]

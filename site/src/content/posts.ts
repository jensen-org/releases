export interface Post {
  slug: string
  title: string
  summary: string
  ready: boolean
}

export const posts: Post[] = [
  { slug: 'the-map-we-didnt-know-we-were-missing', title: 'The map we didn’t know we were missing', summary: 'Turning a pile of imports into a map you can question.', ready: true },
  { slug: 'exact-imports-in-every-language', title: 'How do you get exact imports in every language?', summary: 'Grammars, path rules, and knowing exact from guessed.', ready: false },
  { slug: 'search-without-a-vector-database', title: 'How do you search code without a vector database?', summary: 'Plain search, embeddings, and a reason for every hit.', ready: false },
  { slug: 'guarding-git-from-an-agent', title: 'How do you guard git from an agent?', summary: 'Our git hooks, and the pushes they refuse.', ready: false },
  { slug: 'update-without-killing-your-shells', title: 'How does an app update without killing your shells?', summary: 'Upgrading the app while your terminals keep running.', ready: false },
  { slug: 'what-an-iframe-sandbox-buys', title: 'What does an iframe sandbox actually buy?', summary: 'What a plugin can do, and what it can’t see.', ready: false },
  { slug: 'a-remote-box-without-credentials', title: 'How can a remote box work without holding a credential?', summary: 'The box asks your machine. The token never leaves it.', ready: false },
]

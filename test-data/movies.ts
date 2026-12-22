// The sample movies in media/Movies. Jellyfin keeps the year in the title.
export const movies = [
  { title: 'Test Movie One (2024)', year: 2024 },
  { title: 'Test Movie Two (2023)', year: 2023 },
  { title: 'Test Movie Three (2022)', year: 2022 },
] as const;

export const allTitles = movies.map((m) => m.title).sort();

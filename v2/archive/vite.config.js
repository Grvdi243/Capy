// La V2 sert ses propres voix françaises depuis v2/public/voix-fr.
export default {
  root: import.meta.dirname,
  base: '/Capy/v2/',
  build: {
    rolldownOptions: {
      input: ['index.html','apercu-creatures.html'].map(name=>import.meta.dirname+'/'+name)
    }
  },
}

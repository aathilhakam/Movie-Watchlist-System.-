import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowDownWideNarrow, ArrowLeft, ArrowUpRight, BookmarkPlus, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Clock3, Eye, EyeOff, Film, Heart, LayoutDashboard, LockKeyhole, Menu, Search, Settings2, SlidersHorizontal, Star, Trash2, TrendingUp, X } from 'lucide-react';
import { authorizeMovieDeletion, deleteMovie, errorMessage, getMovie, getMovies, getStatistics } from './services/api.js';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/movies', label: 'My collection', icon: Film },
  { to: '/watchlist', label: 'Watchlist', icon: BookmarkPlus },
  { to: '/watching', label: 'Currently watching', icon: Activity },
  { to: '/watched', label: 'Watched', icon: Check },
  { to: '/favorites', label: 'Favourites', icon: Heart },
  { to: '/statistics', label: 'Insights', icon: TrendingUp },
];
const date = (value, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => value ? new Date(value).toLocaleDateString(undefined, opts) : '—';

function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState('');
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 3200); return () => clearTimeout(t); } }, [toast]);
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Clapperboard size={19}/></span><span>reel<span className="brand-accent">good</span></span><button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={19}/></button></div>
      <div className="side-label">LIBRARY</div><nav className="side-nav">{nav.map(item => { const Icon = item.icon; return <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18}/><span>{item.label}</span></NavLink>; })}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><span className="note-orb"><Clapperboard size={16}/></span><strong>Your story, one film at a time.</strong><p>Keep every watch, thought and favourite in one place.</p></div><span className="side-version">PERSONAL MOVIE JOURNAL</span></div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu"/>}
    <main className="main-area"><header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumbs">YOUR SPACE <span>/</span> <b>{(nav.find(n => n.to === location.pathname)?.label || (location.pathname.includes('/movie/') ? 'MOVIE DETAILS' : location.pathname.includes('new') || location.pathname.includes('edit') ? 'MOVIE EDITOR' : 'YOUR LIBRARY')).toUpperCase()}</b></div><span className="readonly-badge"><LockKeyhole size={13}/> READ-ONLY DEMO</span></header>
      <Routes>
        <Route path="/" element={<Dashboard notify={setToast}/>}/><Route path="/movies" element={<MoviesPage mode="all" notify={setToast}/>}/><Route path="/watchlist" element={<MoviesPage mode="watchlist" notify={setToast}/>}/><Route path="/watching" element={<MoviesPage mode="watching" notify={setToast}/>}/><Route path="/watched" element={<MoviesPage mode="watched" notify={setToast}/>}/><Route path="/favorites" element={<MoviesPage mode="favorites" notify={setToast}/>}/><Route path="/statistics" element={<StatisticsBoundary><Statistics/></StatisticsBoundary>}/><Route path="/movies/new" element={<ReadOnlyNotice/>}/><Route path="/movies/:id/edit" element={<ReadOnlyNotice/>}/><Route path="/movie/:id" element={<MovieDetails notify={setToast}/>}/><Route path="*" element={<NotFound/>}/>
      </Routes>
      <footer className="footer">Made for the love of movies <span>✦</span> All your stories, in one place</footer>
    </main>{toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p className="subtitle">{subtitle}</p>}</div>{action}</div>; }
function Loading() { return <div className="loading"><span className="spinner"/>Finding the good stuff…</div>; }
function ErrorBox({ message, retry }) { return <div className="error-box"><strong>Something went off script.</strong><span>{message}</span>{retry && <button className="button button-quiet" onClick={retry}>Try again</button>}</div>; }
function Empty({ title = 'Nothing in this scene yet', text = 'Your personal movie journal will appear here.', action = false }) { return <div className="empty-state"><div className="empty-icon"><Film size={23}/></div><h3>{title}</h3><p>{text}</p></div>; }

function ReadOnlyNotice() { return <div className="page"><div className="readonly-notice"><LockKeyhole size={20}/><div><strong>This is a read-only demo</strong><p>Movie details and viewing insights are available to browse. Collection changes are disabled.</p></div><Link to="/movies" className="button button-quiet">Back to collection</Link></div></div>; }

function Dashboard({ notify }) {
  const [movies, setMovies] = useState([]); const [stats, setStats] = useState(null); const [error, setError] = useState('');
  const load = () => Promise.all([getMovies(), getStatistics()]).then(([m, s]) => { setMovies(m); setStats(s); setError(''); }).catch(e => setError(errorMessage(e)));
  useEffect(() => { load(); }, []);
  const recent = [...movies].sort((a,b) => new Date(b.addedAt)-new Date(a.addedAt)).slice(0,4);
  const watched = [...movies].filter(m => m.status === 'WATCHED').sort((a,b) => new Date(b.watchedAt||0)-new Date(a.watchedAt||0)).slice(0,4);
  const top = [...movies].filter(m => m.rating != null).sort((a,b) => b.rating-a.rating).slice(0,4);
  if (error) return <div className="page"><PageHeading eyebrow="YOUR CINEMA" title="Your Movie Universe" subtitle="Every movie has a story. Keep yours organized."/><ErrorBox message={error} retry={load}/></div>;
  if (!stats) return <div className="page"><Loading/></div>;
  const tiles = [{ label:'IN YOUR COLLECTION', value:stats.totalMovies, icon:Film, color:'red' }, { label:'WATCHED', value:stats.watchedMovies, icon:Check, color:'green' }, { label:'ON YOUR LIST', value:stats.plannedMovies, icon:BookmarkPlus, color:'blue' }, { label:'CURRENTLY WATCHING', value:stats.watchingMovies, icon:Activity, color:'purple' }, { label:'FAVOURITES', value:stats.favoriteMovies, icon:Heart, color:'pink' }, { label:'YOUR AVG. RATING', value:stats.averageRating ? `${stats.averageRating} / 10` : '—', icon:Star, color:'gold' }];
  return <div className="page dashboard-page"><PageHeading eyebrow="YOUR CINEMA" title="Your Movie Universe" subtitle="Every movie has a story. Keep yours organized."/>
    <MovieCarousel movies={movies}/>
    <div className="section-kicker"><span>AT A GLANCE</span><i/></div><section className="stats-grid">{tiles.map(({ label,value,icon:Icon,color }) => <div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon size={17}/></div><span className="stat-label">{label}</span><strong>{value}</strong><span className="stat-foot">{label.includes('RATING') && stats.averageRating ? 'From your rated films' : 'In your movie journal'}</span></div>)}</section>
    <section className="dashboard-columns"><div className="content-panel"><div className="panel-heading"><div><span className="section-tag">FRESHLY FILED</span><h2>Recently added</h2></div><Link to="/movies" className="text-link">View all <ArrowUpRight size={14}/></Link></div>{!movies.length ? <Empty/> : <MovieStrip movies={recent}/>}</div><div className="content-panel watched-panel"><div className="panel-heading"><div><span className="section-tag">THE AFTERGLOW</span><h2>Recently watched</h2></div><Link to="/watched" className="text-link">View all <ArrowUpRight size={14}/></Link></div>{!watched.length ? <div className="small-empty">Your next favourite is waiting to be watched.</div> : watched.map(m => <Link to={`/movie/${m.id}`} className="recent-row" key={m.id}><Poster movie={m} small/><div className="recent-info"><strong>{m.title}</strong><span>{date(m.watchedAt)}</span></div><div className="recent-rating">{m.rating ? <><Star size={13} fill="currentColor"/> {m.rating}</> : '—'}</div></Link>)}</div></section>
    <section className="content-panel top-panel"><div className="panel-heading"><div><span className="section-tag">THE DIRECTOR'S CUT</span><h2>Your top-rated picks</h2></div><Link to="/movies" className="text-link">Your collection <ArrowUpRight size={14}/></Link></div>{!top.length ? <div className="small-empty">Rate a watched movie to see your top picks here.</div> : <MovieStrip movies={top}/>}</section>
  </div>;
}

function MovieCarousel({ movies }) {
  const [active, setActive] = useState(0);
  const [spacing, setSpacing] = useState(() => Math.min(228, Math.max(112, window.innerWidth * .17)));
  const startX = useRef(null);
  const navigate = useNavigate();
  const step = direction => setActive(index => movies.length ? (index + direction + movies.length) % movies.length : 0);
  useEffect(() => { if (movies.length) setActive(index => index % movies.length); }, [movies.length]);
  useEffect(() => { const resize = () => setSpacing(Math.min(228, Math.max(112, window.innerWidth * .17))); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, []);
  if (!movies.length) return <section className="movie-carousel-section"><div className="carousel-heading"><span>YOUR COLLECTION</span><span>0 FILMS</span></div><Empty title="Your shelf is waiting" text="Your movie collection will appear here."/></section>;
  const visible = movies.map((movie, index) => {
    let offset = index - active;
    if (offset > movies.length / 2) offset -= movies.length;
    if (offset < -movies.length / 2) offset += movies.length;
    return { movie, index, offset };
  }).filter(item => Math.abs(item.offset) <= 2);
  const selected = movies[active];
  const onKeyDown = event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
  };
  const endSwipe = event => {
    if (startX.current == null) return;
    const distance = event.changedTouches[0].clientX - startX.current;
    if (Math.abs(distance) > 40) step(distance < 0 ? 1 : -1);
    startX.current = null;
  };
  return <section className="movie-carousel-section" aria-label="Movie collection carousel">
    <div className="carousel-heading"><div><span>YOUR COLLECTION</span><strong>Take a closer look</strong></div><span>{String(active + 1).padStart(2, '0')} <i>/</i> {String(movies.length).padStart(2, '0')}</span></div>
    <div className="carousel-stage" tabIndex={0} onKeyDown={onKeyDown} onTouchStart={event => { startX.current = event.touches[0].clientX; }} onTouchEnd={endSwipe}>
      <button className="carousel-arrow carousel-prev" onClick={() => step(-1)} aria-label="Previous movie"><ChevronLeft size={20}/></button>
      {visible.map(({ movie, index, offset }) => <div key={movie.id} className={`carousel-card ${offset === 0 ? 'is-active' : ''}`} style={{ zIndex: offset === 0 ? 20 : 10 - Math.abs(offset), '--x': `${offset * spacing}px`, '--z': `${(5 - Math.abs(offset)) * 12}px`, '--scale': offset === 0 ? 1 : Math.abs(offset) === 1 ? .84 : .68, '--rotation': `${offset * -31}deg` }}>
        <button className="carousel-poster-button" onFocus={() => setActive(index)} onClick={() => offset === 0 ? navigate(`/movie/${movie.id}`) : setActive(index)} aria-label={`${movie.title}${offset === 0 ? ', open details' : ', focus poster'}`} aria-pressed={offset === 0}>
          <Poster movie={movie}/><span className="carousel-poster-title">{movie.title}</span>{movie.rating != null && <span className="carousel-rating"><Star size={12} fill="currentColor"/> {movie.rating}</span>}
        </button>
      </div>)}
      <button className="carousel-arrow carousel-next" onClick={() => step(1)} aria-label="Next movie"><ChevronRight size={20}/></button>
    </div>
    <div className="carousel-caption"><div><strong>{selected.title}</strong><span>{selected.year} <i>·</i> {selected.genre} <i>·</i> {selected.duration} min</span></div><Link to={`/movie/${selected.id}`} className="text-link">View details <ArrowUpRight size={14}/></Link></div>
    <div className="carousel-progress" aria-label={`Movie ${active + 1} of ${movies.length}`}>{movies.map((movie, index) => <button key={movie.id} className={index === active ? 'active' : ''} onClick={() => setActive(index)} aria-label={`Show ${movie.title}`}/>)}</div>
  </section>;
}

function Poster({ movie, small = false }) { return <div className={`poster ${small ? 'poster-small' : ''}`}>{movie.posterUrl ? <img src={movie.posterUrl} alt={`${movie.title} poster`} onError={e => { e.currentTarget.style.display='none'; e.currentTarget.nextSibling.style.display='flex'; }}/> : null}<div className="poster-fallback" style={{ display: movie.posterUrl ? 'none' : 'flex' }}><Film size={small ? 17 : 25}/><span>{movie.title?.slice(0,1)}</span></div><span className="poster-shade"/></div>; }
function MovieStrip({ movies }) { return <div className="movie-strip">{movies.map(m => <Link className="strip-card" to={`/movie/${m.id}`} key={m.id}><Poster movie={m}/><div className="strip-meta"><strong>{m.title}</strong><span>{m.year} <b>·</b> {m.genre}</span></div>{m.rating && <span className="poster-rating"><Star size={12} fill="currentColor"/> {m.rating}</span>}</Link>)}</div>; }

function MoviesPage({ mode, notify }) {
  const titles = { all:['THE COLLECTION','Movies','Explore your personal cinema collection.'], watchlist:['UP NEXT','Your watchlist','The films you can’t wait to sit down with.'], watching:['IN PROGRESS','Currently watching','Pick up where you left off.'], watched:['THE VIEWING ROOM','Watched movies','Every story you’ve experienced, all together.'], favorites:['THE KEEPERS','Your favourites','The films that found a place in your heart.'] }[mode];
  const [movies,setMovies] = useState([]), [busy,setBusy] = useState(true), [error,setError] = useState(''); const [search,setSearch] = useState(''), [genre,setGenre] = useState(''), [year,setYear] = useState(''), [status,setStatus] = useState(''), [rating,setRating] = useState(''), [sort,setSort] = useState('added'); const [filters,setFilters] = useState(false), [deleteTarget,setDeleteTarget] = useState(null);
  const load = () => { setBusy(true); const params = { search: search || undefined, genre: genre || undefined, year: year || undefined, status: status || undefined, rating: rating || undefined, sort }; if (mode==='favorites') params.favorite='true'; if (mode==='watchlist') params.status='PLANNED'; if (mode==='watching') params.status='WATCHING'; if (mode==='watched') params.status='WATCHED'; getMovies(params).then(data => { setMovies(data); setError(''); }).catch(e => setError(errorMessage(e))).finally(() => setBusy(false)); };
  useEffect(() => { const timer = setTimeout(load, 180); return () => clearTimeout(timer); }, [mode,search,genre,year,status,rating,sort]);
  const genres = useMemo(() => [...new Set(movies.map(m=>m.genre))].sort(), [movies]);
  const clearFilters = () => { setSearch('');setGenre('');setYear('');setStatus('');setRating('');setSort('added'); };
  const cancelDeletion = () => { setDeleteTarget(null); notify('Deletion cancelled. No changes were made.'); };
  return <div className="page"><PageHeading eyebrow={titles[0]} title={titles[1]} subtitle={titles[2]}/>
    <div className="filter-toolbar"><label className="search-field"><Search size={17}/><input placeholder="Search your movies…" value={search} onChange={e=>setSearch(e.target.value)}/>{search && <button onClick={()=>setSearch('')} aria-label="Clear search"><X size={15}/></button>}<kbd>⌘ K</kbd></label><button className={`button button-filter ${filters?'selected':''}`} onClick={()=>setFilters(v=>!v)}><SlidersHorizontal size={16}/> Filters <ChevronDown size={15}/></button><label className="sort-select"><ArrowDownWideNarrow size={15}/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="added">Recently added</option><option value="title">Title A–Z</option><option value="year">Release year</option><option value="rating">Top rated</option></select></label></div>
    {filters && <div className="filter-drawer"><div className="filter-field"><label>GENRE</label><select value={genre} onChange={e=>setGenre(e.target.value)}><option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select></div><div className="filter-field"><label>RELEASE YEAR</label><input type="number" placeholder="Any year" value={year} onChange={e=>setYear(e.target.value)}/></div>{mode==='all' && <div className="filter-field"><label>VIEWING STATUS</label><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="PLANNED">Planned</option><option value="WATCHING">Watching</option><option value="WATCHED">Watched</option></select></div>}<div className="filter-field"><label>MIN RATING</label><select value={rating} onChange={e=>setRating(e.target.value)}><option value="">Any rating</option>{[9,8,7,6,5,4,3,2,1].map(n=><option key={n} value={n}>{n}+ stars</option>)}</select></div><button className="clear-button" onClick={clearFilters}>Clear filters</button></div>}
    <div className="result-line"><span>{busy ? 'Updating your library…' : `${movies.length} ${movies.length===1?'film':'films'}`}</span><span>{mode==='watchlist'?'YOUR NEXT VIEWING':mode==='watched'?'COMPLETED FILMS':'PERSONAL COLLECTION'}</span></div>
    {error ? <ErrorBox message={error} retry={load}/> : busy ? <Loading/> : movies.length ? <div className="movie-grid">{movies.map(movie=><MovieCard key={movie.id} movie={movie} onDelete={()=>setDeleteTarget(movie)}/>)}</div> : <Empty title={search || genre || year || status || rating ? 'No films match these filters' : titles[1] + ' is waiting'} text={search || genre || year || status || rating ? 'Try adjusting or clearing your filters.' : 'No movies are available in this section yet.'}/>} {deleteTarget && <DeleteAuthorizationModal movie={deleteTarget} onClose={cancelDeletion} onDeleted={movieId=>{setMovies(items=>items.filter(item=>item.id!==movieId));setDeleteTarget(null);notify('Movie deleted successfully.');}}/>}</div>;
}

function MovieCard({ movie, onDelete }) { return <article className="movie-card"><Link className="card-poster-link" to={`/movie/${movie.id}`}><Poster movie={movie}/>{movie.rating != null && <span className="poster-rating"><Star size={12} fill="currentColor"/>{movie.rating}</span>}<span className={`status-pill ${movie.status.toLowerCase()}`}>{movie.status==='WATCHING'?'Watching':movie.status==='WATCHED'?'Watched':'Planned'}</span></Link><div className="card-hover-actions"><Link to={`/movie/${movie.id}`}>View details</Link><button type="button" onClick={onDelete}><Trash2 size={13}/> Delete</button></div>{movie.favorite && <span className="favorite-marker" aria-label="Favourite"><Heart size={16} fill="currentColor"/></span>}<div className="card-copy"><Link to={`/movie/${movie.id}`}><h3>{movie.title}</h3></Link><div className="card-subline">{movie.year}<span>·</span>{movie.genre}</div><div className="card-footer"><span><Clock3 size={13}/>{movie.duration} min</span><span className="card-status-readonly">{movie.status==='WATCHING'?'Watching':movie.status==='WATCHED'?'Watched':'Planned'}</span></div></div></article>; }

function MovieDetails({ notify }) {
  const {id}=useParams(),navigate=useNavigate();const [movie,setMovie]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true),[deleteOpen,setDeleteOpen]=useState(false);
  const load=()=>{setBusy(true);getMovie(id).then(setMovie).catch(e=>setError(errorMessage(e))).finally(()=>setBusy(false));};useEffect(load,[id]);
  if(busy)return <div className="page"><Loading/></div>;if(error)return <div className="page"><ErrorBox message={error} retry={load}/></div>;if(!movie)return null;
  return <div className="page detail-page"><Link className="back-link" to="/movies"><ArrowLeft size={15}/> Back to collection</Link><div className="detail-layout"><div className="detail-poster"><Poster movie={movie}/><div className={`detail-favorite ${movie.favorite?'is-favorite':''}`}><Heart size={16} fill={movie.favorite?'currentColor':'none'}/>{movie.favorite?'In your favourites':'Not marked as favourite'}</div></div><div className="detail-copy"><div className="eyebrow">A FILM IN YOUR JOURNAL</div><h1>{movie.title}</h1><div className="detail-meta"><span>{movie.year}</span><i>·</i><span>{movie.genre}</span><i>·</i><span>{movie.duration} min</span></div><div className="detail-status-row"><span className={`status-pill ${movie.status.toLowerCase()}`}>{movie.status==='WATCHING'?'Currently watching':movie.status==='WATCHED'?'Watched':'Planned'}</span></div>{movie.rating&&<div className="detail-score"><Star size={18} fill="currentColor"/><strong>{movie.rating}</strong><span>/ 10 YOUR RATING</span></div>}{movie.description&&<section className="detail-section"><div className="section-tag">THE STORY</div><p>{movie.description}</p></section>}{movie.review&&<section className="detail-section review-section"><div className="section-tag">YOUR NOTE</div><blockquote>“{movie.review}”</blockquote></section>}<div className="detail-facts">{movie.director&&<div><span>DIRECTOR</span><b>{movie.director}</b></div>}<div><span>ADDED TO JOURNAL</span><b>{date(movie.addedAt)}</b></div>{movie.watchedAt&&<div><span>WATCHED ON</span><b>{date(movie.watchedAt)}</b></div>}</div><div className="detail-actions"><button className="button button-danger" onClick={()=>setDeleteOpen(true)}><Trash2 size={15}/> Delete movie</button></div></div></div>{deleteOpen&&<DeleteAuthorizationModal movie={movie} onClose={()=>{setDeleteOpen(false);notify('Deletion cancelled. No changes were made.');}} onDeleted={()=>{setDeleteOpen(false);notify('Movie deleted successfully.');navigate('/movies');}}/>}</div>;
}

function DeleteAuthorizationModal({ movie, onClose, onDeleted }) {
  const [step,setStep]=useState('confirm'),[password,setPassword]=useState(''),[showPassword,setShowPassword]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const verifyAndDelete=async event=>{
    event.preventDefault();setBusy(true);setError('');
    try { const { token }=await authorizeMovieDeletion(movie.id,password);setPassword('');await deleteMovie(movie.id,token);onDeleted(movie.id); }
    catch (requestError) { setError(errorMessage(requestError)); }
    finally { setBusy(false); }
  };
  return <div className="modal-backdrop" role="presentation"><section className="authorization-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
    <div className="authorization-icon"><LockKeyhole size={20}/></div>
    {step==='confirm'?<><span className="section-tag">MOVIE REMOVAL</span><h2 id="delete-modal-title">Delete this movie?</h2><div className="confirm-movie"><Poster movie={movie}/><strong>{movie.title}</strong></div><p className="authorization-copy">Are you sure you want to delete this movie? Owner authorization is required.</p><div className="authorization-actions"><button className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-danger" onClick={()=>setStep('password')}>Continue</button></div></>:<form onSubmit={verifyAndDelete}><span className="section-tag">OWNER AUTHORIZATION</span><h2 id="delete-modal-title">Owner Authorization Required</h2><p className="authorization-copy">Enter the owner password to authorize this movie deletion.</p><label className="password-label" htmlFor="owner-delete-password">OWNER PASSWORD</label><div className="password-input-wrap"><input id="owner-delete-password" className="owner-password-field owner-password-input" type={showPassword?'text':'password'} placeholder="XXXXXXX" value={password} onChange={event=>setPassword(event.target.value)} autoComplete="off" required/><button className="password-visibility" type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>{error&&<div className="authorization-error" role="alert">{error}</div>}<div className="authorization-actions"><button type="button" className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button><button className="button button-danger" disabled={busy||password.length===0}>{busy?'Verifying…':'Verify Password'}</button></div></form>}
  </section></div>;
}

class StatisticsBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('Statistics page render failed:', error); }
  render() {
    if (this.state.error) return <div className="page"><PageHeading eyebrow="YOUR PATTERNS" title="Insights are having a moment." subtitle="Your movie journal is still safe."/><div className="error-box"><strong>We couldn’t draw these charts.</strong><span>{this.state.error.message || 'An unexpected display error occurred.'}</span><Link className="button button-quiet" to="/">Back to dashboard</Link></div></div>;
    return this.props.children;
  }
}

function Statistics() {
  const [data,setData]=useState(null),[error,setError]=useState('');const load=()=>getStatistics().then(result=>{if(!result||typeof result!=='object')throw new Error('The statistics API returned an unexpected response.');setData({...result,totalMovies:Number(result.totalMovies)||0,watchedMovies:Number(result.watchedMovies)||0,watchTimeHours:Number(result.watchTimeHours)||0,averageRating:Number(result.averageRating)||0,genreDistribution:Array.isArray(result.genreDistribution)?result.genreDistribution:[],watchedByMonth:Array.isArray(result.watchedByMonth)?result.watchedByMonth:[],ratingDistribution:Array.isArray(result.ratingDistribution)?result.ratingDistribution:[]});}).catch(e=>setError(errorMessage(e)));useEffect(()=>{load();},[]);
  if(error)return <div className="page"><PageHeading eyebrow="YOUR PATTERNS" title="The way you watch." subtitle="A little perspective on your personal cinema."/><ErrorBox message={error} retry={load}/></div>;if(!data)return <div className="page"><Loading/></div>;
  const colors=['#36C6A0','#A3E635','#4D9F7C','#78B59A','#4D826E','#B1CA70','#5F9A9C','#7FA64C'];const months=data.watchedByMonth.map(item=>({...item,label:new Date(`${item.name}-01T00:00:00`).toLocaleDateString(undefined,{month:'short',year:'2-digit'})}));const ratings=Array.from({length:10},(_,i)=>({name:String(i+1),value:data.ratingDistribution.find(r=>Number(r.name)===i+1)?.value||0}));
  return <div className="page statistics-page"><PageHeading eyebrow="YOUR PATTERNS, IN PICTURES" title="The way you watch." subtitle="A little perspective on your personal cinema."/><div className="insight-cards"><Insight label="TOTAL WATCHED" value={data.watchedMovies} unit="films" icon={Check}/><Insight label="TIME WELL SPENT" value={data.watchTimeHours} unit="hours" icon={Clock3}/><Insight label="YOUR AVERAGE" value={data.averageRating||'—'} unit="/ 10" icon={Star}/><Insight label="IN THE COLLECTION" value={data.totalMovies} unit="films" icon={Clapperboard}/></div><div className="chart-grid"><ChartPanel title="Genres in your collection" tag="THE MIX"><div className="chart-wrap">{data.genreDistribution.length?<ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.genreDistribution} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={4}>{data.genreDistribution.map((x,i)=><Cell key={x.name} fill={colors[i%colors.length]}/>)}</Pie><Tooltip contentStyle={{background:'#101D18',border:'1px solid #20372C',borderRadius:10,color:'#F5F7F5'}}/></PieChart></ResponsiveContainer>:<ChartEmpty/>}</div><div className="legend-list">{data.genreDistribution.slice(0,5).map((item,i)=><span key={item.name}><i style={{background:colors[i%colors.length]}}/>{item.name}<b>{item.value}</b></span>)}</div></ChartPanel><ChartPanel title="Your ratings" tag="THE VERDICT"><div className="chart-wrap">{ratings.some(x=>x.value)?<ResponsiveContainer width="100%" height="100%"><BarChart data={ratings}><CartesianGrid stroke="#20372C" vertical={false}/><XAxis dataKey="name" tick={{fill:'#9BAAA1',fontSize:11}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:'#9BAAA1',fontSize:11}} axisLine={false} tickLine={false} width={25}/><Tooltip contentStyle={{background:'#101D18',border:'1px solid #20372C',borderRadius:10,color:'#F5F7F5'}}/><Bar dataKey="value" name="Films" fill="#FBBF24" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>:<ChartEmpty/>}</div><p className="chart-caption">A snapshot of the scores you’ve given.</p></ChartPanel><div className="wide-chart"><ChartPanel title="Films watched over time" tag="THE VIEWING LOG"><div className="chart-wrap">{months.length?<ResponsiveContainer width="100%" height="100%"><BarChart data={months}><CartesianGrid stroke="#20372C" vertical={false}/><XAxis dataKey="label" tick={{fill:'#9BAAA1',fontSize:11}} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:'#9BAAA1',fontSize:11}} axisLine={false} tickLine={false} width={25}/><Tooltip contentStyle={{background:'#101D18',border:'1px solid #20372C',borderRadius:10,color:'#F5F7F5'}}/><Bar dataKey="value" name="Films watched" fill="#36C6A0" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>:<ChartEmpty text="Your viewing activity will appear here once you mark a film as watched."/>}</div></ChartPanel></div></div></div>;
}
function Insight({label,value,unit,icon:Icon}){return <div className="insight-card"><div className="insight-icon"><Icon size={17}/></div><span>{label}</span><strong>{value}<small> {unit}</small></strong></div>;}
function ChartPanel({title,tag,children}){return <section className="chart-panel"><div className="panel-heading"><div><span className="section-tag">{tag}</span><h2>{title}</h2></div></div>{children}</section>;}
function ChartEmpty({text='Your collection insights will appear here when viewing data is available.'}){return <div className="chart-empty"><Activity size={21}/><span>{text}</span></div>;}
function NotFound(){return <div className="page"><div className="not-found"><span>404</span><h1>That scene isn’t in the script.</h1><p>Let’s get you back to your movie journal.</p><Link className="button button-primary" to="/">Back to overview</Link></div></div>;}

export default App;

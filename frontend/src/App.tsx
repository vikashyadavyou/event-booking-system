import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import { Loading, Layout, Notice } from './components'
import { Discovery, EventDetails, Home } from './events'
import { AuthPage, Dashboard, Profile } from './account'
import { Bookings, BookingDetails } from './bookings'
import { AdminDashboard, AdminEvents, EditEvent } from './admin'

function Guard({admin=false}:{admin?:boolean}) {const {user,loading,error,retry,logout}=useAuth(); const location=useLocation(); if(loading)return <div className="container section"><Loading/></div>; if(error)return <div className="container section"><Notice error>{error}</Notice><div className="form-actions"><button className="button button-dark" onClick={retry}>Try again</button><button className="button button-outline" onClick={logout}>Sign out</button></div></div>;if(!user)return <Navigate to="/login" state={{from:location.pathname}} replace/>;if(admin&&user.role!=='ADMIN')return <Navigate to="/dashboard" replace/>;return <Outlet/>}
export default function App(){return <Routes><Route element={<Layout/>}><Route index element={<Home/>}/><Route path="events" element={<Discovery/>}/><Route path="events/:id" element={<EventDetails/>}/><Route path="login" element={<AuthPage/>}/><Route path="register" element={<AuthPage register/>}/><Route element={<Guard/>}><Route path="dashboard" element={<Dashboard/>}/><Route path="profile" element={<Profile/>}/><Route path="bookings" element={<Bookings/>}/><Route path="bookings/:id" element={<BookingDetails/>}/></Route><Route element={<Guard admin/>}><Route path="admin" element={<AdminDashboard/>}/><Route path="admin/events" element={<AdminEvents/>}/><Route path="admin/events/new" element={<EditEvent/>}/><Route path="admin/events/:id/edit" element={<EditEvent/>}/></Route><Route path="*" element={<div className="container section"><h1>Page not found.</h1><p>We couldn’t find that page.</p></div>}/></Route></Routes>}

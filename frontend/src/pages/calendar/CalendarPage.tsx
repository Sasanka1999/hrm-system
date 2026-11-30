import React, { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { ChevronLeft, ChevronRight, Plus, X, Calendar as CalendarIcon, CheckCircle2, Circle, Trash2, Clock } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, 
  isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek, 
  isToday, parseISO } from 'date-fns';

interface CalendarEvent {
  id: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  eventType: string;
  isAllDay: boolean;
  isCompleted: boolean;
  employeeId: number | null;
  employeeName: string;
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startTime: format(new Date(), "yyyy-MM-dd'T'09:00"),
    endTime: format(new Date(), "yyyy-MM-dd'T'10:00"),
    eventType: 'TASK',
    isAllDay: false,
  });

  useEffect(() => {
    fetchEvents();
  }, [currentDate]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      const res = await axiosClient.get(`/calendar?year=${year}&month=${month}`);
      setEvents(res.data);
    } catch (error) {
      console.error("Failed to fetch events", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosClient.post('/calendar', {
        ...formData,
        startTime: formData.startTime + ":00", // Add seconds
        endTime: formData.endTime + ":00"
      });
      setIsModalOpen(false);
      fetchEvents();
      setFormData({ ...formData, title: '', description: '' });
    } catch (error) {
      alert("Failed to create event");
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await axiosClient.delete(`/calendar/${id}`);
      fetchEvents();
    } catch (error) {
      alert("Failed to delete event");
    }
  };

  const handleToggleComplete = async (id: number) => {
    try {
      await axiosClient.put(`/calendar/${id}/toggle`);
      fetchEvents();
    } catch (error) {
      console.error(error);
    }
  };

  // Calendar Grid Logic
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  // Get events for selected date
  const selectedDateEvents = events.filter(event => 
    isSameDay(parseISO(event.startTime), selectedDate)
  );

  const getEventColor = (type: string) => {
    switch (type) {
      case 'MEETING': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'TASK': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'REMINDER': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col md:flex-row gap-6">
      
      {/* Left Side - Calendar Grid */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon className="h-6 w-6 text-indigo-600" /> 
            {format(currentDate, 'MMMM yyyy')}
          </h1>
          <div className="flex gap-2">
            <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-2 hover:bg-slate-100 rounded-lg border border-slate-200">
              <ChevronLeft className="h-5 w-5 text-slate-600" />
            </button>
            <button onClick={() => setCurrentDate(new Date())} className="px-4 py-2 hover:bg-slate-100 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700">
              Today
            </button>
            <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-2 hover:bg-slate-100 rounded-lg border border-slate-200">
              <ChevronRight className="h-5 w-5 text-slate-600" />
            </button>
            <button onClick={() => setIsModalOpen(true)} className="ml-4 bg-indigo-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-indigo-700 shadow-sm">
              <Plus className="h-4 w-4" /> Add Event
            </button>
          </div>
        </div>

        {/* Days of Week */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs font-bold text-slate-400 uppercase tracking-wider py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-2 flex-1 auto-rows-fr">
          {calendarDays.map((day) => {
            const isSelected = isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const hasEvents = events.some(e => isSameDay(parseISO(e.startTime), day));
            const isTodayDate = isToday(day);

            return (
              <button
                key={day.toString()}
                onClick={() => setSelectedDate(day)}
                className={`
                  min-h-[80px] p-2 rounded-xl border flex flex-col items-center justify-start transition-all
                  ${!isCurrentMonth ? 'bg-slate-50 border-transparent text-slate-400' : 'bg-white border-slate-100 hover:border-indigo-300'}
                  ${isSelected ? 'ring-2 ring-indigo-600 ring-offset-1 border-transparent shadow-md' : ''}
                `}
              >
                <span className={`
                  h-8 w-8 flex items-center justify-center rounded-full text-sm font-bold
                  ${isTodayDate ? 'bg-indigo-600 text-white' : ''}
                  ${!isTodayDate && isSelected ? 'text-indigo-600' : ''}
                  ${!isTodayDate && !isSelected ? 'text-slate-700' : ''}
                `}>
                  {format(day, 'd')}
                </span>
                
                {/* Event Dots */}
                {hasEvents && (
                  <div className="flex gap-1 mt-2 flex-wrap justify-center">
                    {events.filter(e => isSameDay(parseISO(e.startTime), day)).slice(0, 3).map((e, idx) => (
                      <div key={idx} className={`h-1.5 w-1.5 rounded-full ${e.eventType === 'MEETING' ? 'bg-blue-500' : e.eventType === 'TASK' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Side - Events for Selected Day */}
      <div className="w-full md:w-96 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
        <div className="border-b border-slate-100 pb-4 mb-4">
          <h2 className="text-lg font-bold text-slate-800">
            {format(selectedDate, 'EEEE, MMMM d')}
          </h2>
          <p className="text-sm text-slate-500">{selectedDateEvents.length} events scheduled</p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3">
          {selectedDateEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <CalendarIcon className="h-12 w-12 mb-2 text-slate-200" />
              <p>No events for this day.</p>
            </div>
          ) : (
            selectedDateEvents.map(event => (
              <div key={event.id} className={`p-4 rounded-xl border ${getEventColor(event.eventType)} transition-all`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <button onClick={() => handleToggleComplete(event.id)} className="mt-0.5">
                      {event.isCompleted ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Circle className="h-5 w-5 opacity-50" />}
                    </button>
                    <div>
                      <h3 className={`font-bold text-sm ${event.isCompleted ? 'line-through opacity-70' : ''}`}>{event.title}</h3>
                      <p className="text-xs mt-1 opacity-80 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> 
                        {format(parseISO(event.startTime), 'hh:mm a')} - {format(parseISO(event.endTime), 'hh:mm a')}
                      </p>
                      {event.description && <p className="text-xs mt-2 opacity-90">{event.description}</p>}
                    </div>
                  </div>
                  <button onClick={() => handleDelete(event.id)} className="text-rose-500 hover:bg-rose-50 p-1 rounded">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">Create New Event</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:bg-slate-100 p-1 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateEvent} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Title</label>
                <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Team Meeting" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Start Time</label>
                  <input required type="datetime-local" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">End Time</label>
                  <input required type="datetime-local" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Event Type</label>
                <select value={formData.eventType} onChange={e => setFormData({...formData, eventType: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="TASK">Task</option>
                  <option value="MEETING">Meeting</option>
                  <option value="REMINDER">Reminder</option>
                  <option value="PERSONAL">Personal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description (Optional)</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none" placeholder="Add details..." />
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2.5 rounded-lg hover:bg-indigo-700 shadow-sm transition-colors">
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
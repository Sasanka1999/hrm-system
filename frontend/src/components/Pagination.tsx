import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  totalItems: number;
  currentPage: number;
  rowsPerPage: number;
  setCurrentPage: (page: number) => void;
  setRowsPerPage: (rows: number) => void;
}

export default function Pagination({ totalItems, currentPage, rowsPerPage, setCurrentPage, setRowsPerPage }: Props) {
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;

  return (
    <div className="p-4 border-t flex flex-col md:flex-row justify-between items-center bg-gray-50 gap-4">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Show</span>
        <select 
          value={rowsPerPage} 
          onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
          className="border rounded px-2 py-1 outline-none"
        >
          {[10, 25, 50, 100, 500].map(size => <option key={size} value={size}>{size}</option>)}
        </select>
        <span>entries (Total: {totalItems})</span>
      </div>
      <div className="flex items-center gap-2">
        <button disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} className="px-3 py-1 border rounded bg-white disabled:opacity-50 hover:bg-gray-100 flex items-center gap-1">
          <ChevronLeft size={16}/> Prev
        </button>
        <span className="text-sm font-medium">Page {currentPage} of {totalPages}</span>
        <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} className="px-3 py-1 border rounded bg-white disabled:opacity-50 hover:bg-gray-100 flex items-center gap-1">
          Next <ChevronRight size={16}/>
        </button>
      </div>
    </div>
  );
}
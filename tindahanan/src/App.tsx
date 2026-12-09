
import './App.css'
import Homepage from './Homepage'
import StorePage from './StorePage'
import { BrowserRouter, Route, Routes } from 'react-router'

function App() {

  return (
    <>
    <div>
          <BrowserRouter>
        <Routes>
          <Route index element={<Homepage />} />
          <Route path='/t/:slug' element={<StorePage />} />
        </Routes>
      </BrowserRouter>
    </div>
    </>
  )
}

export default App

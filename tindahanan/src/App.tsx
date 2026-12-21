
import './App.css'
import Homepage from './Homepage'
import StoreManagement from './StoreManagement'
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
          <Route path='/createStore' element={<StoreManagement />} />
        </Routes>
      </BrowserRouter>
    </div>
    </>
  )
}

export default App

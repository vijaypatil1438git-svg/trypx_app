
import { Route, Routes } from 'react-router-dom';
import './App.css'
import DynamicFormBuilder from './component/DynamicFormBuilder'
import FullPageMap from './component/FullPageMap'


function App() {
  
  return (
    <div className="App">
      <Routes>
        <Route path="/app/createform" element={<DynamicFormBuilder />} />
        <Route path="/app/pois" element={<FullPageMap />} />
        <Route path="*" element={<h1>404 Not Found</h1>} />
      </Routes>
    </div>
  );
}

export default App

import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { GameProvider } from "./lib/store";
import Home from "./pages/Home";
import CharacterList from "./pages/CharacterList";
import Social from "./pages/Social";
import Login from "./pages/Login";
import { Toaster } from "./components/ui/Toaster";

function App() {
  return (
    <Provider>
      <GameProvider>
        <div className="min-h-screen">
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/characters" component={CharacterList} />
            <Route path="/social" component={Social} />
            <Route path="/login" component={Login} />
            <Route>
              <div className="flex items-center justify-center min-h-screen">
                <h1 className="text-2xl text-muted-foreground">404 - Not Found</h1>
              </div>
            </Route>
          </Switch>
          <Toaster />
        </div>
      </GameProvider>
    </Provider>
  );
}

export default App;

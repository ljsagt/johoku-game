"""Observe rendered positions and real draw calls, without changing game state."""

def observe(page):
    page.add_init_script("""(() => {
      const record=window.frame3D={count:0, people:[]};
      function wrap(name, setUp) {
        let library;
        Object.defineProperty(window,name,{
          get(){return library;},
          set(api){library=api;setUp(api);}
        });
      }
      wrap('JohokuScene3D',api=>{
        const make=api.create;
        api.create=(...args)=>{
          const scene=make(...args),draw=scene.draw;
          record.scene=scene;
          scene.draw=(g,width,height,state)=>{
            record.people=[];
            const out=draw(g,width,height,state);
            const frame=g.canvas.getBoundingClientRect();
            const client=q=>[frame.x+q.x*frame.width/width,frame.y+q.y*frame.height/height];
            const screen=(point,z=0)=>client(scene.project(point,z));
            Object.assign(record,{width,height,state,screen,client});
            record.count++;
            record.onFrame?.(record);
            return out;
          };
          return scene;
        };
      });
      wrap('JohokuPeople3D',api=>{
        const make=api.create;
        api.create=(...args)=>{
          const figures=make(...args),person=figures.person;
          record.graph=args[0];
          figures.person=spec=>{
            record.people.push({...spec});
            return person(spec);
          };
          return figures;
        };
      });
    })()""")

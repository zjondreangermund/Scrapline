export function activityStatus(p){return p?.busy?(['solo','online','spectating','connecting'].includes(p.activity)?p.activity:'online'):p?.meet?'meet':'garage';}
export function activityLabel(p){return ({solo:'Solo racing',online:'Online racing',spectating:'Watching',connecting:'Joining race',meet:'Car meet',garage:'Garage'})[activityStatus(p)];}

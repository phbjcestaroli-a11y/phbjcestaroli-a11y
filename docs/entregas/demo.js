
const report='pedido,status,minutos\nA01,entregue,23\nA02,pendente,42\nA03,entregue,31';
let files=[];
window.fetch=async url=>Response.json(url.includes('automations')?[{id:'sla',ready:true,name:'SLA por motorista',description:'Simule a consulta de três entregas e exporte um relatório CSV de exemplo.'}]:files);
window.EventSource=class extends EventTarget {
  constructor(){
    super();
    const steps=['Consultando 3 remessas de exemplo','2 entregues e 1 pendente','Gerando relatório CSV'];
    let n=0;
    this.timer=setInterval(()=>{
      if(n<steps.length) this.emit('log',{line:steps[n++]});
      else {
        files=[{filename:'entregas.csv',url:URL.createObjectURL(new Blob([report],{type:'text/csv'})),createdAt:new Date(),size:report.length}];
        this.emit('status',{status:'completed',result:{filename:'entregas.csv'}});
        this.close();
      }
    },650);
  }
  emit(type,data){this.dispatchEvent(new MessageEvent(type,{data:JSON.stringify(data)}))}
  close(){clearInterval(this.timer)}
};

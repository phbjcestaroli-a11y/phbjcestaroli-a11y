
window.fetch=async (url,opts)=>{
  if(url==='/transcribe'){
    await new Promise(resolve=>setTimeout(resolve,700));
    return Response.json({suggested_filename:'Reunião de produto.txt',transcription:'Na próxima sexta-feira, a equipe vai revisar o protótipo do painel e apresentar o relatório de entregas. Pedro vai reunir os comentários dos usuários.'});
  }
  if(url==='/save'){
    const {filename,text}=JSON.parse(opts.body);
    const drive=document.querySelector('#driveLink');
    drive.download=filename;
    return Response.json({filename,drive_link:URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))});
  }
  throw Error('Serviço indisponível na demonstração');
};

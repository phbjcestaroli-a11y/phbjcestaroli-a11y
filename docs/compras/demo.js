
const catalog=['Luva de proteção','Luva térmica','Óculos de segurança','Máscara PFF2','Capacete'].map((nome,id)=>({nome,id:id+1}));
window.fetch=async (url,opts)=>{
 if(url==='/api/products')return Response.json(catalog);
 if(url==='/api/search'){
  const product=JSON.parse(opts.body).product;
  if(!catalog.some(p=>p.nome===product))return Response.json({}, {status:400});
  return Response.json({ranking:['Aurora','Atlas','Horizonte'].map((name,i)=>({produto_nome:product,fornecedor_nome:name,preco:12.5+i*2.35,disponivel:i!==2,cidade:'São Paulo',estado:'SP',tipo_preco:'unidade',site:'https://example.org',justificativa:'Comparação simulada por preço e disponibilidade.',email:'compras@example.org',score_final:90-i*10}))});
 }
 return Response.json({});
};


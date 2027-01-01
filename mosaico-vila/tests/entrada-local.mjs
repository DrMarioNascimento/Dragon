import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({ headless: true, executablePath, args: ["--no-sandbox"] });
const origin = process.env.VILA_ORIGIN || "http://127.0.0.1:8765";
if (!/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) throw new Error("Use somente servidor local.");
const edition=process.env.VILA_EDITION || 'mosaico-vila';
assert(['mosaico-vila','mosaico-vila-etica'].includes(edition));
const base=origin+'/'+edition+'/';
const etica=edition==='mosaico-vila-etica';
const ctx=await browser.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
const errs=[];
await ctx.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
await ctx.addInitScript(()=>{localStorage.setItem('SALA_FALSA','1');if(!sessionStorage.SF_UID)sessionStorage.SF_UID='sim'+Math.random().toString(16).slice(2);});
function listen(p){p.on('pageerror',e=>errs.push(e.message));p.on('dialog', d=>d.accept());return p;}
const page=async(u)=>{const p=listen(await ctx.newPage());await p.goto(base+u);return p;};
const seen=async(p,t)=>p.getByText(t,{exact:false}).first().waitFor({state:'visible',timeout:12000});
const fig=async(p,i)=>{const l=p.locator('#figs [data-emoji]');if(await l.count())await l.nth(i).click();};
const b=async(p,name)=>p.getByRole('button',{name,exact:true}).click();
const link=(p,name)=>p.getByRole('link',{name,exact:true});
const criar=p=>link(p,'Criar uma sala');
const contarSalas=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/^SF:salas\/[A-Z0-9]{5}$/.test(k)).length);
const entradaLiberada=p=>p.evaluate(()=>{
  const sala=JSON.parse(localStorage.getItem('SF:salas/'+window.__sala.codigo));
  return JSON.parse(sala.info).liberada;
});
const opcoes=({semTelao,curto,semTroco})=>({semTelao,curto:!!curto,semTroco});
async function conferirConfiguracao(p,esperada) {
  await p.waitForFunction(()=>!!window.__sala?.codigo);
  const {codigo,st}=await p.evaluate(()=>({codigo:window.__sala.codigo,st:window.__sala.st}));
  assert.deepEqual(opcoes(st),esperada,'opções no painel');
  const chave='SF:salas/'+codigo+'/pub/estado';
  await p.waitForFunction(k=>!!localStorage.getItem(k),chave);
  const publicada=await p.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).j),chave);
  assert.deepEqual(opcoes(publicada),esperada,'opções publicadas para os celulares');
  const telao=link(p,'Abrir telão');
  if(esperada.semTelao) assert.equal(await telao.count(),0);
  else {
    await telao.waitFor({state:'visible'});
    assert.equal(await telao.evaluate(a=>a.href),base+'telao/index.html?sala='+codigo);
  }
}
async function alternar(p,id) {
  const campo=p.locator('#'+id);
  const antes=await campo.isChecked();
  const rotulo=p.locator('label[for="'+id+'"], label:has(#'+id+')');
  if(await rotulo.count()) await rotulo.first().click();
  else await campo.click();
  assert.equal(await campo.isChecked(),!antes,id);
}
async function configurar(p) {
  await criar(p).click();
  await p.waitForURL(base+'professor/index.html');
  const google=p.getByRole('button',{name:/Entrar com Google/});
  if(!await p.evaluate(()=>sessionStorage.SF_PROF)) {
    await google.waitFor({state:'visible'});
    assert.equal(await p.locator('#usa-telao').count(),0);
    await google.click();
  }
  await seen(p,'Como será esta partida?');
  await seen(p,'Como você conduz');
  assert.equal(await link(p,'Abrir telão').count(),0);
  assert.equal(await p.locator('.pro-qr svg').count(),0);
}
// Emula as respostas do provedor no componente de acesso, sem enviar credenciais.
async function conferirRecusa() {
  const login=await page('');
  await login.evaluate(async()=>{
    const {iniciarAcesso}=await import('./js/sala/preparo.js');
    const app=document.createElement('div');
    document.body.replaceChildren(app);
    let tentativas=0;
    const banco={
      usuario:async()=>null,
      entrarGoogleNoToque:async()=>{
        if(++tentativas===1) throw {code:'auth/unauthorized-domain'};
        return {email:'visitante@example.test'};
      },
      ehMestre:async()=>false,
      sair:async()=>{app.dataset.saiu='sim';}
    };
    await iniciarAcesso(app,async()=>banco,()=>{app.dataset.autorizou='sim';});
  });
  await b(login,'Entrar com Google');
  await seen(login,'não autorizou o login');
  await b(login,'Entrar com Google');
  await seen(login,'não está na lista de mestres');
  assert.equal(await login.locator('[data-saiu=sim]').count(),1);
  assert.equal(await login.locator('[data-autorizou=sim]').count(),0);
  assert.equal(await contarSalas(login),0);
  await login.close();
  console.log('ok erro de domínio e conta recusada têm mensagens distintas e não criam sala');
}
const opcoesComTelao={semTelao:false,curto:true,semTroco:true};
async function conferirLarguras(p,acao) {
  const original=p.viewportSize();
  for(const width of [320,390,430,1280]) {
    await p.setViewportSize({width,height:844});
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+width);
    if(acao) {
      const caixa=await acao.boundingBox();
      assert(caixa && caixa.height>=44 && caixa.width>=44,'alvo de toque do botão principal em '+width);
    }
  }
  await p.setViewportSize(original);
}
const home=await page('');
await b(home,'Entrar'); await seen(home,'Digite o código de 5');
if (etica) {
  assert.equal(await home.getByRole('link',{name:'Entrar como Professor'}).count(),1);
  assert.equal(await home.getByRole('link',{name:'Abrir telão'}).count(),1);
} else {
  assert.equal(await criar(home).count(),1);
  assert.equal(await home.getByRole('button',{name:'Entrar',exact:true}).count(),1);
  assert.equal(await home.getByLabel('Código da sala').isVisible(),true);
  assert((await home.locator('#cod').boundingBox()).y < (await criar(home).boundingBox()).y,
    'o código aparece antes da criação no celular');
  await b(home,'Como jogar');
  const guia=home.getByRole('dialog',{name:'Como jogar'});
  await guia.waitFor();
  assert.equal(await guia.getByRole('link',{name:/Manual/}).count(),1);
  await b(home,'Fechar instruções');
  await guia.waitFor({state:'hidden'});
  assert.equal(await home.locator('#usa-telao, #so-celular, a[href*="telao/"]').count(),0);
  assert.equal(await home.getByRole('button',{name:/telão/i}).count(),0);
}
assert.equal(await home.getByRole('link',{name:/Simulador/}).count(),0);
await conferirLarguras(home,etica?null:criar(home));
const rehearsal=await page('simulador/');
await rehearsal.locator('#phones').waitFor();
await seen(rehearsal,'Simulador de aula');
console.log('ok abertura 320/390/430/1280 e ensaio local preservado, sem anúncio na abertura');
if(!etica) await conferirRecusa();
const foreign=await page('aluno/');
await foreign.evaluate((other)=>localStorage.setItem('SF:salas/OTHER',JSON.stringify({jogo:other,info:'{}'})),etica?'mosaico-vila':'mosaico-vila-etica');
await foreign.goto(base+'aluno/?sala=OTHER');
await seen(foreign,'Sala não encontrada');
if(!etica) assert(await foreign.locator('#cod').isEditable(),'o código inválido deve permitir correção');
await foreign.evaluate(()=>localStorage.removeItem('SF:salas/OTHER'));
await foreign.close();
const prof=await page(etica?'professor/':'');
if(etica) {
  await prof.getByRole('button',{name:/Entrar com Google/}).click();
  await seen(prof,'Preparar sala');
  assert.equal(await contarSalas(prof),0);
  await b(prof,'Criar sala');
} else {
  await configurar(prof);
  await conferirLarguras(prof,prof.getByRole('button',{name:'Criar sala e continuar'}));
  for(const [id,padrao] of Object.entries({'so-celular':true,'usa-telao':false,'conversas-curtas':false,'carta-ano4':true,'jogar-tambem':false})) {
    assert.equal(await prof.locator('#'+id).isChecked(),padrao,id);
  }
  await alternar(prof,'usa-telao');
  await prof.getByText('Cancelar',{exact:true}).click();
  await criar(prof).waitFor();
  assert.equal(await contarSalas(prof),0,'cancelar não cria sala');
  await configurar(prof);
  await alternar(prof,'usa-telao');
  assert.equal(await prof.locator('#so-celular').isChecked(),false);
  await prof.locator('#previstos').fill('35');
  await alternar(prof,'conversas-curtas');
  await alternar(prof,'carta-ano4');
  assert.equal(await contarSalas(prof),0,'configurar não cria sala');
  await b(prof,'Criar sala e continuar');
  await conferirConfiguracao(prof,opcoesComTelao);
  assert.equal(await contarSalas(prof),1);
  assert.equal(await entradaLiberada(prof),false,'a sala com telão deve nascer fechada');
  await seen(prof,'Liberar entrada');
  assert.equal(await prof.locator('#host-nome').isVisible(),false);
  assert.equal(await prof.evaluate(()=>window.__sala.st.ordem.length),0);
  console.log('ok cancelamento e configuração antes da criação explícita da sala');
}
await prof.locator('.pro-qr svg').waitFor();
const code=await prof.locator('.pro-cod').innerText();assert.match(code,/^[A-Z0-9]{5}$/);
await b(prof,'Copiar link de entrada');await seen(prof,'Link copiado');const invite=await prof.evaluate(()=>navigator.clipboard.readText());assert.equal(invite,base+'aluno/index.html?sala='+code);
const tv=await page('telao/');await tv.setViewportSize({width:1920,height:1080});
await tv.locator('#cod').fill(code.toLowerCase());await b(tv,'Abrir telão');await tv.locator('#telao .tl-convite svg').waitFor();await seen(tv,code);
const tvqr=await tv.locator('#telao .pro-qr svg').innerHTML();assert.equal(tvqr,await prof.locator('.pro-qr svg').innerHTML());
await tv.mouse.move(120,150);await tv.mouse.move(1700,150);await tv.locator('#fs').focus();await tv.locator('#fs').press('Enter');
await tv.waitForFunction(()=>{const t=document.querySelector('#telao');return (document.fullscreenElement===t||t.classList.contains('cheio'))&&!!t.querySelector('.pro-qr svg');},null,{timeout:4000});
console.log('ok criação explícita após autorização, QR idêntico no painel e no telão, inclusive em tela cheia, copiar e telão manual');
if(!etica) {
  const convite=await page('?sala='+code.toLowerCase());
  await convite.waitForURL(base+'aluno/index.html?sala='+code);
  await convite.locator('#cod').waitFor();
  await conferirLarguras(convite,convite.locator('#ir'));
  assert.equal(await convite.locator('#cod').inputValue(),code);
  assert.equal(await convite.locator('#cod').isEditable(),false);
  assert.equal(await convite.locator('#usa-telao, #so-celular, #google').count(),0);
  const figuras=await convite.locator('#figs [data-emoji]').evaluateAll(itens=>itens.map(item=>item.dataset.emoji));
  assert.equal(figuras.length,40);
  assert.equal(new Set(figuras).size,40);
  assert(!figuras.includes('🐸'));
  assert.equal(await convite.locator('[data-forma=n]').getAttribute('aria-checked'),'true');
  await convite.locator('#trocar-sala').click();
  assert(await convite.locator('#cod').isEditable());
  await convite.locator('#cod').fill(code.toLowerCase());
  assert.equal(await convite.locator('#cod').inputValue(),code);
  await convite.locator('#nome').fill('Antes da liberação');
  await convite.locator('[data-forma=n]').click();
  await fig(convite,0);
  await b(convite,'Entrar');
  await seen(convite,'Novas entradas estão fechadas');
  assert.equal(await prof.evaluate(()=>window.__sala.st.ordem.length),0);
  await convite.close();
  await prof.reload();
  await b(prof,'Retomar minha sala');
  await conferirConfiguracao(prof,opcoesComTelao);
  assert.equal(await entradaLiberada(prof),false,'retomar não libera o ingresso');
  await b(prof,'Liberar entrada');
  await seen(prof,'Fechar novas entradas');
  assert.equal(await entradaLiberada(prof),true);
  console.log('ok convite com o código preenchido, sala fechada até a liberação pelo mestre');
}
await home.locator('#cod').fill(code.toLowerCase());await home.locator('#cod').press('Enter');
await home.waitForURL('**/aluno/index.html?sala='+code);
await home.locator('#cod').waitFor();
assert.equal(await home.locator('#cod').inputValue(),code);
await home.locator('#nome').fill('Teste Um');if (!etica) await home.locator('[data-forma=n]').click();await fig(home,0);await b(home,'Entrar');await seen(home,'Você entrou. Aguarde o início');
const direct=listen(await ctx.newPage());await direct.goto(invite);assert.equal(await direct.locator('#cod').inputValue(),code);await direct.locator('#nome').fill('Teste Dois');if(await direct.locator('#figs [data-emoji]').count())await direct.waitForFunction(()=>document.querySelector('#figs [data-emoji]').disabled,null,{timeout:10000});await fig(direct,1);await b(direct,'Entrar');await seen(direct,'Você entrou. Aguarde o início');
await seen(prof,'2 participantes');assert.equal(await tv.getByText('Teste Dois').count(),0);
const original=await home.evaluate(()=>window.__aluno.id);
await b(prof,'Fechar novas entradas');
await prof.locator('.pro-qr svg').waitFor();
const newp=await page('aluno/?sala='+code);await newp.locator('#nome').fill('Ainda não entrou');await fig(newp,2);await b(newp,'Entrar');await seen(newp,'Novas entradas estão fechadas');
await home.reload();await seen(home,'Você entrou. Aguarde o início');assert.equal(await home.evaluate(()=>window.__aluno.id),original);
await home.evaluate(k=>sessionStorage.removeItem('vila-aluno-'+k),code);
await home.reload();await home.locator('#nome').fill('Teste Um');await b(home,'Entrar');try { await seen(home,'Você entrou. Aguarde o início'); } catch (e) { console.log(await home.locator('body').innerText(), await prof.evaluate(()=>window.__sala.st.ordem),errs, await prof.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('SF:')).map(([k,v])=>[k,v.slice(0,90)]))); throw e; }
assert.equal(await home.evaluate(()=>window.__aluno.id),original);
await b(prof,'Reabrir entradas');
await prof.getByRole('button',{name:'Ações para Teste Um'}).click();await b(prof,'Expulsar da sala');await seen(home,'Você saiu desta sala');
await b(home,'Entrar de novo');await home.locator('#nome').fill('Teste Um');await fig(home,0);await b(home,'Entrar');try { await seen(home,'Você entrou. Aguarde o início'); } catch (e) { console.log(await home.locator('body').innerText(), await prof.evaluate(()=>window.__sala.st.ordem),errs, await prof.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('SF:')).map(([k,v])=>[k,v.slice(0,90)]))); throw e; }
assert.notEqual(await home.evaluate(()=>window.__aluno.id),original);await seen(prof,'2 participantes');
console.log('ok manual e QR direto, confirmação, fechamento, reentrada inclusive sem sessão anterior, expulsão e retorno com ID novo');
await b(prof,'Formar as famílias');
await prof.waitForFunction(()=>window.__sala.st.fase==='familias');
if(!etica) {
  assert.equal(await prof.evaluate(()=>window.__sala.st.previstos),35);
  const antes = await prof.evaluate(()=>window.__sala.st);
  await b(prof,'Sortear de novo');
  await prof.waitForFunction(v=>window.__sala.st.v>v,antes.v);
  const depois = await prof.evaluate(()=>window.__sala.st);
  assert.deepEqual(depois.ordem,antes.ordem);
  assert.deepEqual(depois.cartas,antes.cartas);
  assert.notDeepEqual(depois.fams,antes.fams);
  assert.deepEqual(Object.values(depois.fams).flatMap(f=>f.membros).sort(),[...antes.ordem].sort());
}
const pre=await prof.evaluate(()=>Object.fromEntries(Object.entries(window.__sala.st.fams).map(([id,f])=>[id,[...f.membros]])));
await b(prof,'Iniciar partida'); await prof.waitForFunction(()=>window.__sala.st.fase!=='familias');
const pos=await prof.evaluate(()=>Object.fromEntries(Object.entries(window.__sala.st.fams).map(([id,f])=>[id,[...f.membros]])));
assert.deepEqual(pre,pos);
await b(prof,'Encerrar a aula');await seen(home,'Aula encerrada');
await b(prof,'Reabrir a aula');await home.getByText('Aula encerrada',{exact:true}).waitFor({state:'hidden'});
const fase=await prof.evaluate(()=>window.__sala.st.fase);
await prof.reload();await b(prof,'Retomar minha sala');assert.equal(await prof.locator('.pro-cod').innerText(),code);
if(!etica) {
  await conferirConfiguracao(prof,opcoesComTelao);
  assert.equal(await prof.evaluate(()=>window.__sala.st.fase),fase);
  assert.equal(await contarSalas(prof),1,'retomar não duplica a sala');
}
console.log('ok sorteio mantido ao avançar, encerrar/reabrir, retomar sem mudar sala');
if(!etica) {
  const outro=await page('');
  await configurar(outro);
  await alternar(outro,'jogar-tambem');
  await b(outro,'Criar sala e continuar');
  await outro.locator('#host-nome').waitFor();
  const opcoesSemTelao={semTelao:true,curto:false,semTroco:false};
  await conferirConfiguracao(outro,opcoesSemTelao);
  assert.equal(await entradaLiberada(outro),true,'a sala só celular deve nascer aberta');
  assert.equal(await contarSalas(outro),2);
  assert.equal(await outro.evaluate(()=>window.__sala.st.ordem.length),0);
  await outro.locator('#host-nome').fill('Mestre na vila');
  await outro.locator('#host-formas [data-forma=n]').click();
  await outro.locator('#host-figs [data-emoji]').first().click();
  await outro.locator('#host-entrar').click();
  await outro.locator('#mestre-float').waitFor();
  assert.equal(await outro.locator('#mestre-float').innerText(),'Sala');
  assert.deepEqual(await outro.evaluate(()=>window.__sala.st.ordem.map(id=>window.__sala.st.alunos[id].nome)),['Mestre na vila']);
  await outro.locator('#mestre-float').click();
  await outro.locator('.pro-qr svg').waitFor();
  assert.equal(await outro.locator('#mestre-float').innerText(),'Meu jogo');
  await conferirConfiguracao(outro,opcoesSemTelao);
  const codigo=await outro.locator('.pro-cod').innerText();
  const semProjecao=await page('telao/index.html?sala='+codigo);
  await seen(semProjecao,'Esta sala usa só os celulares');
  assert.equal(await semProjecao.locator('#telao').count(),0);
  await semProjecao.close();
  const vizinho=await page('aluno/index.html?sala='+codigo);
  await vizinho.locator('#nome').fill('Visitante');
  await fig(vizinho,1);
  await b(vizinho,'Entrar');
  await seen(vizinho,'Você entrou. Aguarde o início');
  await b(outro,'Formar as famílias');
  await b(outro,'Iniciar partida');
  await outro.waitForFunction(()=>!['entrada','familias'].includes(window.__sala.st.fase));
  const posicao=()=>outro.evaluate(()=>{
    const {st,codigo}=window.__sala;
    const id=localStorage.getItem('vila-prof-sala:host:'+codigo);
    const {nome,emoji,fam}=st.alunos[id];
    return {codigo,id,nome,emoji,fam,fase:st.fase,ano:st.ano};
  });
  const atual=await posicao();
  assert.equal(atual.nome,'Mestre na vila');
  // O início leva automaticamente o mestre jogador à mesma tela dos participantes.
  await outro.locator('#meu').waitFor();
  assert.equal(await outro.locator('#mestre-float').innerText(),'Sala');
  await outro.locator('#mestre-float').click();
  await outro.locator('#prof').waitFor();
  assert.equal(await outro.getByText('Cartas desta partida').count(),0);
  assert.equal(await outro.locator('.pro-barra').isVisible(),true);
  await outro.locator('#mestre-float').click();
  assert.equal(await outro.locator('.pro-barra').isVisible(),false);
  assert.equal(await outro.locator('.pro-qr').isVisible(),false);
  await outro.locator('#meu').waitFor();
  assert.deepEqual(await posicao(),atual,'o mestre alterna entre sala e jogo sem perder a vez ou a identidade');
  console.log('ok sala sem telão, identidade opcional do mestre e acesso ao painel');
}
assert.deepEqual(errs,[]);
await browser.close();

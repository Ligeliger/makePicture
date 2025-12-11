if(!document.getElementById('aiContainer')){
      injectModal()
      .then(()=>addListener());
      
      
}


// content.js
async function injectModal() {
      // 注入 CSS
      const aiLink = document.createElement('link');
      aiLink.rel = 'stylesheet';
      aiLink.href = chrome.runtime.getURL('modal.css');
      document.head.appendChild(aiLink);

      // 注入 HTML
      const response = await fetch(chrome.runtime.getURL('modal.html'));
      const html = await response.text();
      const container = document.createElement('div');
      container.id='aiContainer';
      container.innerHTML = html;
      document.body.appendChild(container);

      //插入记录建立表格
      const tBody=document.getElementById("aiTbody");
      const fragment = document.createDocumentFragment();
      for (let i = 1; i <= 300; i++) {
            const tr = document.createElement('tr');
            tr.innerHTML=`<td>${i}</td>
                        <td>
                              <div style="width:100%;height: 100%;">
                                    <textarea id=${'ai'+i+'-text'} class='needDisable'></textarea>
                              </div>
                        </td>
                        <td>
                              <div style="width:100%;height: 100%;">
                                    <textarea id=${'ai'+i+'-path'} class='needDisable'></textarea>
                              </div>
                        </td>
                        <td id=${'ai'+i+'-process'}></td>`;
            // 构建 tr 内部 td
            fragment.appendChild(tr);
      }
      tBody.appendChild(fragment); // 一次性插入，浏览器只渲染一次
}

//建立监听器
function addListener(){
      //获取需要的对象
      const container = document.getElementById('aiContainer');
      let dirHandle = null;  //用来保存用户选择的保存目录
      let inprocess=false;

      //为关闭按钮注册点击事件
      const closeBtn=document.getElementById("aiCloseBtn");
      closeBtn.addEventListener("click",function(){
            if(inprocess){//检测进程是否结束，如果没有结束提出警示。
                  alert("还有进程尚未完成，请先关闭进程再退出！");
            }else{
                  container.remove();
            }
      })

      //为“是否下载”选项注册事件
      const downloadOpt=document.getElementById('downloadOpt');
      downloadOpt.isSelected=false;
      downloadOpt.addEventListener('click',function(){
            if(downloadOpt.isSelected){
                  downloadOpt.classList.remove('addfolderOpt');
                  downloadOpt.isSelected=false;
                  dirHandle = null;
                  alert("已取消图片下载");
                  folderOpt.classList.remove('addfolderOpt');
                  folderName.style.display="none";
                  folderOpt.isSelected=false;
            }else{
                  downloadOpt.classList.add('addfolderOpt');
                  downloadOpt.isSelected=true;
            }
           
      });
      

      //为“是否创建文件夹”选项注册事件
      const folderOpt=document.getElementById('folderOpt');
      const folderName=document.getElementById('folderName');
      folderOpt.isSelected=false;
      folderOpt.addEventListener('click', async function(){
            
            if(folderOpt.isSelected){
                  dirHandle = null;
                  alert("已取消保存目录选择");
                  folderOpt.classList.remove('addfolderOpt');
                  folderName.style.display="none";
                  folderOpt.isSelected=false;
            }else{
                  try {
                        dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
                        alert("保存目录选择成功！");
                        folderOpt.classList.add('addfolderOpt');
                        folderName.textContent = "当前保存目录: " + dirHandle.name;
                        folderName.style.display="block";
                        folderOpt.isSelected=true;
                        downloadOpt.isSelected=true;
                        downloadOpt.classList.add('addfolderOpt');
                  } catch (e) {
                        console.error("目录未选择：", e);
                        console.log(dirHandle);
                  }
                  
            }
           
      });

     

      //为“start”按钮注册点击事件
      const startBtn=document.getElementById("start");
      startBtn.addEventListener("click",function(){
            //检查必要值是否填写，弹出警示
            const count=parseInt(document.getElementById('aiNumber').value);
            const interval=1000*parseInt(document.getElementById('aiInterval').value);
            const firstText=document.getElementById('aiNumber').value;
            let realNumber;
            if(!(count&&interval&&firstText)){
                  alert("请确保生成次数、间隔时间和第一个生成文本填写完整");
                  return;
            }
            //正式进入任务
            inprocess=true;
            let loadingId=1,loadedId=1;
            let loadingCount=0,loadedCount=0;//一种是监听到图片的数目，一种是下载完图片的数目
            const number=document.getElementById("aiTbody").children.length;//获取表格总记录数

            //设置文本框、按钮等不可用
            disableUI(true);

            //设置进度初始状态，得到填写生成文本的总记录数realNumber,而且建立监听器
            if(downloadOpt.isSelected){
                  console.log("开始建立监听器");
                  //建立新增节点监听器，下载图片
                  setIniStatus(2*count);
                  monitorPic(2*count);
                  
            }else{
                  setIniStatus(count);
            }
            
            //遍历表格发出生成文本
            sendReq();

            //为“停止生成”按钮注册点击事件
            const stopBtn=document.getElementById("stop");
            stopBtn.addEventListener("click",function(){
                  inprocess=false;
                  loadingId=realNumber+1;
                  disableUI(false);
            });

            async function sendReq(){
                  for(let i=1;i<=realNumber;i++){
                        const text=document.getElementById('ai'+i+'-text').value;
                        if(!inprocess){break;}
                        if(i==1){
                              await intervalSend(text,0);
                        }else{
                              await intervalSend(text,interval);
                        }
                        if(!downloadOpt.isSelected){
                              document.getElementById('ai'+i+'-process').innerHTML='1/'+count;//发送进度更新
                        }
                        
                        for(let j=0;j<=count-2;j++){
                              if(!inprocess){break;}
                              await intervalSend(undefined,interval);
                              if(!downloadOpt.isSelected){
                                    document.getElementById('ai'+i+'-process').innerHTML=j+2+'/'+count;//发送进度更新
                              }
                        } 
                  }
                  if(!(downloadOpt.isSelected)){
                        disableUI(false);
                        inprocess=false;
                  }
            }

            function setIniStatus(count){
                  for(let i=1;i<=number;i++){
                        if(document.getElementById('ai'+i+'-text').value){
                              document.getElementById('ai'+i+'-process').innerHTML='0/'+count;
                        }else{
                              realNumber=i-1;break;
                        }
                  }
            }
            function monitorPic(count){
                  const observer = new MutationObserver(mutations => {
                        mutations.forEach(mutation => {
                              mutation.addedNodes.forEach(node => {
                                    //监听新增节点的子节点，找到img
                                    const nodeObs=new MutationObserver(mutations=>{
                                          mutations.forEach(mutation=>{
                                                mutation.addedNodes.forEach(async (childNode)=>{
                                                      if (childNode.tagName !== 'BUTTON'){return;}
                                                      const img=childNode.firstChild;
                                                      if(!(img?.src)){return;}
                                                      const path=document.getElementById('ai'+loadingId+'-path').value;
                                                      loadingCount++;
                                                      if(loadingCount===count){
                                                            loadingId++;
                                                            loadingCount=0;
                                                      }
                                                      if(loadingId==realNumber+1){
                                                            //stop按钮时，让其值等于这个
                                                            nodeObs.disconnect();
                                                            observer.disconnect();
                                                            disableUI(false);
                                                            inprocess=false;
                                                      }
                                                      const res=await fetch(img.src);
                                                      const blob=await res.blob();
                                                      //监听到新图片
                                                      if (!dirHandle) {
                                                            downloadA(blob,path);
                                                      }else{
                                                            await downloadB(blob,path);
                                                      }
                                                      loadedCount++;
                                                      console.log("下载一个新图片,loadedCount:",loadedCount);
                                                      const process=document.getElementById('ai'+loadedId+'-process');
                                                      const status=loadedCount+'/'+count;
                                                      console.log(loadedId+"状态已更新");
                                                      process.innerHTML=status;
                                                      if(loadedCount===count){
                                                            loadedId++;
                                                            loadedCount=0;
                                                      }
                                                      nodeObs.disconnect();
                                                          
                                                
                                                })
                                          });
                                    })
                                    nodeObs.observe(node, { childList: true, subtree: true });
                              
                              });
                        });
                  });
                  const target=document.querySelector(".sc-7165b472-0.joaCbM");
                  observer.observe(target, { childList: true, subtree: false });
            }
            function downloadA(blob,path){
                  //如果不指定下载目录，直接下载到浏览器默认路径
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download =path+Date.now()+'.png';
                  a.click();
                  URL.revokeObjectURL(url);
            }
            async function downloadB(blob,path){
                  //如果指定下载目录，下载到指定文件夹
                  let saveDir = dirHandle;//先定位到用户选定目录
                  if(path){
                        saveDir = await dirHandle.getDirectoryHandle(path, { create: true });
                  }
                  const fileName = Date.now() + ".png";
                  const fileHandle = await saveDir.getFileHandle(fileName, { create: true });
                  const writable = await fileHandle.createWritable();
                  await writable.write(blob);
                  await writable.close();
            }
      });


}

function disableUI(bool) {
      //改变页面文本框和按钮是否可用
      document.getElementById('folderOpt').classList.toggle('is-disabled', bool);
      document.getElementById('downloadOpt').classList.toggle('is-disabled', bool);
      document.getElementById('aiInterval').classList.toggle('is-disabled', bool);
      document.getElementById('aiNumber').classList.toggle('is-disabled', bool);
      document.getElementById('start').classList.toggle('is-disabled', bool);
      const tdDisable = document.querySelectorAll('.needDisable');
      tdDisable.forEach(item => {
            item.classList.toggle('is-disabled', bool);
      });
}


function send(text){
      //发送文本的动作
      console.log("进入send函数，此时text为：",text);
      if(text){
            //将内容填写到网页文本框，并模拟真实用户输入触发事件
            console.log("要发送的文本是：",text);
            const input=document.querySelector(".sc-18deeb1d-8.DwQls");//这个地方看能不能换更稳定的选择器
            input.focus();
            input.value=text;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));// 派发 input 事件，让网页感知到变化
            console.log("已经填入的文本是：",input.value);
      }
      
      //点击网页的提交按钮
      const submitBtn=document.querySelector('[aria-label="提交提示"]');//这个地方看能不能换更稳定的选择器//这是网页的提交提示按钮
      submitBtn?.click();
      console.log(text,"已发送成功");
}

async function intervalSend(text,interval){
      //间隔一段时间发送文本
      console.log("进入intervalSend函数");
      return new Promise((resolve,reject)=>{
            setTimeout(()=>{
                  if(text){send(text);}
                  else{send();}
                  resolve();
            },interval);
      })
}


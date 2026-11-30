import backBg from "../assets/back_bg.png";
import {supabase} from "../lib/supabase.ts";
import {InventoryRestored} from "../services/inventoryRestored.ts";
import {useEffect, useState} from "react";
import {showToast} from "../lib/toast.ts";
import {ToastContainer} from "react-toastify";
import {getThumbnailUrl} from "../services/storage.ts";

type Props = {
  ref: React.RefObject<HTMLDialogElement | null>;
  isOpen: boolean;
  onClose: ()=> void;
  onRestored: ()=> Promise<void>;
}
type trashList = {
  no: number;
  name: string;
  option_name: string;
  deleted_at: string;
  thumbnail: string;
}

async function getInventory(){
  const { data, error } = await supabase
    .from("inventory")
    .select("no, name, option_name, deleted_at, thumbnail")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? []
}

export default function InventoryTrash({ref: trashDialog, isOpen, onClose,onRestored } : Props) {
  const [trashList, setTrashList] = useState<trashList[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(()=>{
    if (!isOpen) return;
    void getInventory()
      .then((data)=>setTrashList(data ?? []))
      .catch((err)=>console.error(err))
      .finally(()=>setIsLoading(false));
  }, [isOpen])

  return (
    <dialog ref={trashDialog} onClose={onClose}>
      <div className='dialog_header'>
        <p className='dialog_title'>휴지통</p>
        <span className='material-symbols-rounded' onClick={()=>trashDialog.current?.close()}>close</span>
      </div>
      <div className='dialog_body'>
        <div className='trash_box'>
          <ul>
            {isLoading ?
              <li className='trash_item'>불러오는 중</li>
              :
              trashList.map(item=>(
                <li className='trash_item' key={item.no}>
                    <div className='trash_item_info'>
                      <img src={item.thumbnail ? getThumbnailUrl(item.thumbnail) : backBg} alt="상품 썸네일"/>
                      <div className='trash_item_info_text'>
                        <p className='item_name'>{item.name}</p>
                        <p className='item_option'>{item.option_name}</p>
                      </div>
                    </div>
                  <div className='trash_btns'>
                    <button type="button" onClick={async () => {
                      const restored = await InventoryRestored({no: item.no, deletedAt: item.deleted_at});
                      if (!restored) return;

                      setTrashList((prev)=>prev.filter((i)=>i.no !== item.no));
                      showToast('복원에 성공했습니다.', "inventory_trash");
                      await onRestored();
                    }}>복원하기
                    </button>
                    <button className='btn_r' type={"button"}>영구 삭제</button>
                  </div>
                </li>)
              )
            }
          </ul>
        </div>
      </div>
      <div className='dialog_footer'>
        <button type={"button"}  onClick={()=>trashDialog.current?.close()}>닫기</button>
      </div>
      <ToastContainer containerId={'inventory_trash'}/>
    </dialog>
  )
}
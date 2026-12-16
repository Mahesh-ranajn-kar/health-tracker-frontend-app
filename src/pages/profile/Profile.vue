<template>
  <section>
    <div class="page-heading">
      <h2>My Personal Profile &amp; Info</h2>
      <p>
        Update your account credentials, avatar, professional bio, and
        notification preferences.
      </p>
    </div>
    <a-card class="profile-card" :bordered="false">
      <div class="profile-summary">
        <a-avatar :src="currentUser.profileImage || currentUser.avatar" :size="88" shape="circle">{{
          currentUser.name?.charAt(0) }}</a-avatar>
        <div>
          <h2>{{ currentUser.name }}</h2>
          <a-tag color="purple">{{ currentUser.role?.name }}</a-tag>
        </div>
      </div>

      <a-divider />
      <a-form layout="vertical" :model="profileDraft" @finish="saveProfile">
        <a-row :gutter="20">
          <a-col :xs="24" :md="12">
            <a-form-item label="Full Name">
              <a-input v-model:value="profileDraft.name" required />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :md="12">
            <a-form-item label="Email Address">
              <a-input v-model:value="profileDraft.email" type="email" :disabled="true" />
            </a-form-item>
          </a-col>

          <a-col :xs="24" :md="12">
            <a-form-item label="Password" >
              <a-input-password v-model:value="profileDraft.password" placeholder="Leave blank to keep current password" />
            </a-form-item>
          </a-col>

          <a-col :xs="24" :md="12">
            <a-form-item label="Confirm Password" >
              <a-input-password v-model:value="profileDraft.confirmPassword" placeholder="Confirm password" />
            </a-form-item>
          </a-col>

          <a-divider orientation="left">Profile Image</a-divider>
          <a-col :xs="24" :md="12">
            <div class="image-upload-row">
              <div class="upload-panel">
                <a-upload :show-upload-list="false" accept="image/*" :before-upload="handleProfileImage">
                  <a-button><i class="fa-solid fa-cloud-arrow-up button-icon" />Choose
                    Image</a-button> </a-upload><small>PNG or JPG, maximum 2 MB</small>
              </div>
              <div class="image-preview">
                <a-avatar v-if="profileDraft.profileImage" :src="profileDraft.profileImage" :size="104" />
                <a-avatar v-else :size="104"><i class="fa-regular fa-image" /></a-avatar>
                <a-button v-if="profileDraft.profileImage" danger type="text" shape="circle" title="Remove image"
                  @click="profileDraft.profileImage = ''">
                  <i class="fa-solid fa-trash" />
                </a-button>
              </div>
            </div>
          </a-col>

        </a-row>

        <!-- <a-divider orientation="left">Notification Channel Preferences</a-divider>
        <a-space direction="vertical" size="middle">
          <a-checkbox v-model:checked="profileDraft.pushNotifs">Receive instant push notifications for new user
            registrations</a-checkbox>
          <a-checkbox v-model:checked="profileDraft.emailDigest">Receive weekly activity digest reports via
            email</a-checkbox>
        </a-space>-->
        <div class="form-actions">
          <a-button type="primary" html-type="submit" :loading="saving">Update My Profile</a-button>
        </div> 

      </a-form>
    </a-card>
  </section>
</template>

<script setup>
import { ref } from "vue";
import { message } from "ant-design-vue";
import { storeToRefs } from "pinia";
import { usePulseStore } from "../../stores/pulse.js";
import { userService } from "../user-management/userService.js";
import "./styles.css"



const store = usePulseStore();
const { currentUser } = storeToRefs(store);
const saving = ref(false);
const profileDraft = ref({ ...currentUser.value, password: "", confirmPassword: "" });

function handleProfileImage(file) {
  if (!file.type.startsWith("image/")) {
    message.error("Please select an image file");
    return false;
  }
  if (file.size > 2 * 1024 * 1024) {
    message.error("Image must be smaller than 2 MB");
    return false;
  }
  const reader = new FileReader();
  reader.onload = () => {
    profileDraft.value.profileImage = reader.result;
  };
  reader.onerror = () => message.error("Could not read image");
  reader.readAsDataURL(file);
  return false;
}

async function saveProfile() {
  saving.value = true;
  try {
    const newUser = { ...profileDraft.value }
    const prevUser = { ...currentUser.value }
    console.log(prevUser)

    const isPasswordMatch = newUser.password === newUser.confirmPassword
    if(!isPasswordMatch) {
      message.error('Password and confirm password do not match!')
      return
    }

    const userPayload = {
      id: prevUser.id,
      email: prevUser.email,
      isActive: prevUser.isActive,
      roleId: prevUser.role.id,
      name: newUser.name,
      profileImage: newUser.profileImage || "",
      password: newUser.password ? newUser.password : ""
    }

    const res = await userService.updateUser(userPayload)
    
    if(res.success) {
      message.success("Profile updated");
      const userInfo = res.data
      delete userInfo.activities;
      console.log(userInfo)
      localStorage.setItem('user', JSON.stringify(userInfo))
      store.setCurrentUser(userInfo)

    }

  } catch (e) {
    message.error(e.message || "Could not update profile");
  } finally {
    saving.value = false;
  }
}
</script>

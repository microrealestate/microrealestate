import axios from 'axios';
import { action, computed, flow, makeObservable, observable } from 'mobx';
import apiClient, { setAccessToken } from '../utils/apiClient';
import type Store from './Store';
import { errorStatus } from './utils';

type SessionUser = {
  firstname?: string;
  lastname?: string;
  email?: string;
};

export default class User {
  store: Store;
  token: string | undefined = undefined;
  firstName: string | undefined = undefined;
  lastName: string | undefined = undefined;
  email: string | undefined = undefined;

  constructor(store: Store) {
    this.store = store;

    makeObservable(this, {
      token: observable,
      firstName: observable,
      lastName: observable,
      email: observable,
      signedIn: computed,
      setUserFromSession: action,
      signUp: flow,
      signIn: flow,
      signOut: flow,
      forgotPassword: flow,
      resetPassword: flow,
      changePassword: flow
    });
  }

  get signedIn() {
    return !!this.token;
  }

  setUserFromSession(
    { firstname, lastname, email }: SessionUser,
    accessToken: string
  ) {
    this.firstName = firstname;
    this.lastName = lastname;
    this.email = email;
    this.token = accessToken;
    setAccessToken(accessToken);
  }

  *signUp(
    firstname: string,
    lastname: string,
    email: string,
    password: string
  ) {
    try {
      yield apiClient.post('/authenticator/landlord/signup', {
        firstname,
        lastname,
        email,
        password
      });
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *signIn(email: string, password: string) {
    try {
      yield apiClient.post('/authenticator/landlord/signin', {
        email,
        password
      });
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *signOut() {
    try {
      yield apiClient.delete('/authenticator/landlord/signout');
      this.firstName = undefined;
      this.lastName = undefined;
      this.email = undefined;
      this.token = undefined;
      setAccessToken(null);
      window?.sessionStorage.clear();
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *forgotPassword(email: string) {
    try {
      yield apiClient.post('/authenticator/landlord/forgotpassword', {
        email
      });
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *resetPassword(resetToken: string, password: string) {
    try {
      yield apiClient.patch('/authenticator/landlord/resetpassword', {
        resetToken,
        password
      });
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *changePassword(currentPassword: string, newPassword: string) {
    try {
      yield apiClient.patch('/authenticator/landlord/changepassword', {
        currentPassword,
        newPassword
      });
      return { status: 200 };
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      return { status: errorStatus(error), error: message };
    }
  }
}
